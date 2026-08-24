const express = require('express');
const path = require('path');
const pool = require('./src/config/db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ==========================================
// RUTAS DE LA API (Backend)
// ==========================================

// 1. Obtener los horarios disponibles para mostrar en la web
app.get('/api/horarios', async (req, res) => {
    try {
        const result = await pool.query("SELECT * FROM horarios WHERE estado = 'libre' ORDER BY fecha, hora ASC");
        res.json(result.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Error en el servidor al obtener horarios');
    }
});

// 2. Registrar un turno reservado por el paciente (con teléfono, modalidad y nombre)
app.post('/api/reservar', async (req, res) => {
    const { horario_id, nombre_paciente, telefono_paciente, modalidad } = req.body;
    
    try {
        await pool.query('BEGIN');
        await pool.query("UPDATE horarios SET estado = 'ocupado' WHERE id = $1", [horario_id]);

        const nuevaReserva = await pool.query(
            'INSERT INTO turnos (horario_id, nombre_paciente, telefono_paciente, modalidad, estado) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [horario_id, nombre_paciente, telefono_paciente || '', modalidad || 'Presencial', 'confirmado']
        );

        await pool.query('COMMIT');
        res.json({ success: true, message: 'Turno reservado con éxito', turno: nuevaReserva.rows[0] });
    } catch (err) {
        await pool.query('ROLLBACK');
        console.error(err.message);
        res.status(500).send('Error al procesar la reserva');
    }
});

// 3. (PANEL ADMIN) Obtener TODOS los horarios con datos completos (Paciente, Teléfono, Link Meet y Modalidad)
app.get('/api/admin/horarios-todos', async (req, res) => {
    try {
        const query = `
            SELECT h.*, t.nombre_paciente, t.telefono_paciente, t.link_meet, t.modalidad 
            FROM horarios h 
            LEFT JOIN turnos t ON h.id = t.horario_id 
            ORDER BY h.id ASC
        `;
        const result = await pool.query(query);
        res.json(result.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Error al obtener todos los horarios');
    }
});

// 4. (PANEL ADMIN) Eliminar un horario de la agenda
app.delete('/api/admin/horarios/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('DELETE FROM turnos WHERE horario_id = $1', [id]);
        await pool.query('DELETE FROM horarios WHERE id = $1', [id]);
        res.json({ success: true, message: 'Horario eliminado con éxito' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Error al eliminar el horario');
    }
});

// 5. (PANEL ADMIN) Crear espacios fijos por Día de la Semana (Plantilla Semanal)
app.post('/api/admin/tanda', async (req, res) => {
    const { diaSemana, horaInicio, horaFin, intervaloMinutos } = req.body;
    
    try {
        const diasTarget = diaSemana === 'todos' 
            ? ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'] 
            : [diaSemana];

        await pool.query('BEGIN');
        let turnosCreados = 0;

        for (const dia of diasTarget) {
            let [hInicio, mInicio] = horaInicio.split(':').map(Number);
            let [hFin, mFin] = horaFin.split(':').map(Number);

            let minutosActuales = hInicio * 60 + mInicio;
            const minutosFin = hFin * 60 + mFin;

            while (minutosActuales + parseInt(intervaloMinutos) <= minutosFin) {
                let horaH = Math.floor(minutosActuales / 60).toString().padStart(2, '0');
                let horaM = (minutosActuales % 60).toString().padStart(2, '0');
                let horaStr = `${horaH}:${horaM}`;

                const existe = await pool.query(
                    'SELECT id FROM horarios WHERE LOWER(fecha) = LOWER($1) AND hora = $2',
                    [dia, horaStr]
                );

                if (existe.rows.length === 0) {
                    await pool.query(
                        'INSERT INTO horarios (fecha, hora, estado, es_fijo) VALUES ($1, $2, $3, $4)',
                        [dia, horaStr, 'libre', true]
                    );
                    turnosCreados++;
                }

                minutosActuales += parseInt(intervaloMinutos);
            }
        }

        await pool.query('COMMIT');
        res.json({ success: true, message: `Plantilla procesada. Se crearon ${turnosCreados} espacios nuevos.` });
    } catch (err) {
        await pool.query('ROLLBACK');
        console.error(err.message);
        res.status(500).send('Error al crear la tanda fija');
    }
});

// 6. (PANEL ADMIN) Liberar un turno ocupado
app.put('/api/admin/horarios/liberar/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('BEGIN');
        await pool.query('DELETE FROM turnos WHERE horario_id = $1', [id]);
        await pool.query("UPDATE horarios SET estado = 'libre' WHERE id = $1", [id]);
        await pool.query('COMMIT');
        res.json({ success: true, message: 'Turno liberado con éxito' });
    } catch (err) {
        await pool.query('ROLLBACK');
        console.error(err.message);
        res.status(500).send('Error al liberar el turno');
    }
});

// 7. (PANEL ADMIN) Asignar o actualizar paciente fijo (con teléfono, link de Meet y modalidad)
app.post('/api/admin/asignar-paciente', async (req, res) => {
    const { horarioId, nombre, telefono, linkMeet, modalidad } = req.body;
    try {
        await pool.query('BEGIN');
        
        await pool.query("UPDATE horarios SET estado = 'ocupado' WHERE id = $1", [horarioId]);
        
        const turnoExistente = await pool.query('SELECT id FROM turnos WHERE horario_id = $1', [horarioId]);

        if (turnoExistente.rows.length > 0) {
            await pool.query(
                'UPDATE turnos SET nombre_paciente = $1, telefono_paciente = $2, link_meet = $3, modalidad = $4 WHERE horario_id = $5',
                [nombre, telefono || 'Paciente Fijo', linkMeet || '', modalidad || 'Presencial', horarioId]
            );
        } else {
            await pool.query(
                'INSERT INTO turnos (horario_id, nombre_paciente, telefono_paciente, link_meet, modalidad, estado) VALUES ($1, $2, $3, $4, $5, $6)',
                [horarioId, nombre, telefono || 'Paciente Fijo', linkMeet || '', modalidad || 'Presencial', 'confirmado']
            );
        }

        await pool.query('COMMIT');
        res.json({ success: true });
    } catch (err) {
        await pool.query('ROLLBACK');
        console.error("Error al asignar paciente:", err.message);
        res.status(500).send('Error al asignar paciente');
    }
});

// ==========================================
// RUTAS DE BORRADO MASIVO (ADMIN)
// ==========================================

// A. Eliminar todos los turnos que estén libres
app.delete('/api/admin/horarios-libres', async (req, res) => {
    try {
        await pool.query("DELETE FROM horarios WHERE estado = 'libre'");
        res.json({ success: true, message: 'Se eliminaron todos los turnos libres.' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Error al eliminar los turnos libres');
    }
});

// B. Eliminar todos los turnos de un día específico (ej: 'Lunes')
app.delete('/api/admin/horarios-dia/:dia', async (req, res) => {
    const { dia } = req.params;
    try {
        await pool.query('BEGIN');
        await pool.query("DELETE FROM turnos WHERE horario_id IN (SELECT id FROM horarios WHERE LOWER(fecha) = LOWER($1))", [dia]);
        await pool.query("DELETE FROM horarios WHERE LOWER(fecha) = LOWER($1)", [dia]);
        await pool.query('COMMIT');
        res.json({ success: true, message: `Se eliminaron todos los turnos del día ${dia}.` });
    } catch (err) {
        await pool.query('ROLLBACK');
        console.error(err.message);
        res.status(500).send('Error al eliminar los turnos del día');
    }
});

// C. Vaciar absolutamente toda la agenda
app.delete('/api/admin/horarios-todos-reset', async (req, res) => {
    try {
        await pool.query('BEGIN');
        await pool.query('DELETE FROM turnos');
        await pool.query('DELETE FROM horarios');
        await pool.query('COMMIT');
        res.json({ success: true, message: 'Se reinició la agenda por completo.' });
    } catch (err) {
        await pool.query('ROLLBACK');
        console.error(err.message);
        res.status(500).send('Error al vaciar la agenda');
    }
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`🚀 Servidor backend corriendo en http://localhost:${PORT}`);
});
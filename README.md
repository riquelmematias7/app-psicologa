# 🧠 Web Institucional & Sistema de Gestión de Turnos para Psicología

Aplicación web *Full-Stack* desarrollada a medida para la práctica profesional de psicología. El sistema combina una landing page institucional centrada en la conversión y la empatía con un **panel de administración privado** para la gestión automatizada de agendas, turnos fijos y recordatorios por WhatsApp.

## 📋 Descripción del Proyecto
Este proyecto soluciona la gestión operativa de un consultorio psicológico digital y presencial. Permite a los pacientes visualizar en tiempo real los espacios libres estructurados por día y reservar su turno de forma intuitiva. Por su parte, la profesional cuenta con un panel de control avanzado para configurar plantillas semanales de horarios, asignar pacientes fijos, liberar turnos y realizar un seguimiento ágil de su agenda.

## ⚙️ Características Principales
- **Arquitectura Full-Stack Cliente-Servidor:** Backend robusto en Node.js con Express y persistencia de datos relacional en PostgreSQL.
- **Grilla de Disponibilidad en Tiempo Real:** Interfaz frontend responsiva que sincroniza los horarios libres y ocupados directamente desde la base de datos.
- **Panel de Administración Privado (`admin.html`):** 
  - Generador automatizado de tandas de turnos fijos por día y franja horaria.
  - Gestión integral (asignación, liberación y borrado masivo de turnos).
  - Enlaces directos de integración con **Google Meet / Zoom** y **WhatsApp API** para el envío automatizado de recordatorios a pacientes.
- **Diseño UI/UX Armónico:** Estética profesional basada en una paleta de colores violeta pastel/lavanda (`--bg-main`, `--accent-violet`), diseñada para transmitir calma, confianza y accesibilidad en cualquier dispositivo (Mobile First).

## 🛠️ Stack Tecnológico
- **Backend:** Node.js, Express.js (`v5`)
- **Base de Datos:** PostgreSQL (`pg` pool de conexiones)
- **Frontend:** HTML5, CSS3 (Diseño responsivo con CSS Grid y Flexbox)
- **Librerías / Utilidades:** `dotenv` para gestión de entorno

## 🚀 Cómo probar el proyecto localmente

1. Clonar el repositorio:
   ```bash
   git clone [https://github.com/riquelmematias7/app-psicologa.git](https://github.com/riquelmematias7/app-psicologa.git)

2. Instalar las dependencias del servidor:
   ```bash
   npm install

3. Configurar las variables de entorno creando un archivo .env en la raíz (basado en el esquema local de PostgreSQL):
   ```bash
   PORT=3000
   DATABASE_URL=postgresql://usuario:contraseña@localhost:5432/db_psicologa

4. Iniciar el servidor local en modo desarrollo/producción:
   ```bash
   npm start

5. Acceder desde el navegador a http://localhost:3000 para ver la web pública, o a http://localhost:3000/admin.html para ingresar al panel de control (Contraseña de prueba: admin123)


Desarrollado con fines profesionales como solución de software a medida.

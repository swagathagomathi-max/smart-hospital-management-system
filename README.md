# Smart Hospital Management System — VS Code Setup

This project was exported from Google AI Studio and prepared to run locally in Visual Studio Code.

## Technology used by the running application

- Frontend: React + TypeScript + Vite
- Backend/API: Node.js + Express + TypeScript (`server.ts`)
- Database used by the running application: SQLite (`hospital.db`) via Node's built-in `node:sqlite` module
- DSA demonstrations: TypeScript implementations in `src/dsa/structures.ts`
- Java JDBC classes and `database/HospitalDB.sql` are included as separate reference/demo material in the project. They are **not** the live backend/database used by the current website.

The app creates `hospital.db` automatically the first time the server starts. It seeds the predefined hospitals and fictional sample doctors. Patient, appointment, and queue records start empty.

## 1. Install prerequisites

1. Install **Node.js 22.13 or newer**. Node 22.16 LTS or newer is suitable. This project uses Node's built-in `node:sqlite` module.
2. Install Visual Studio Code.
3. Open VS Code and install the recommended extensions if desired: ESLint and Prettier.

Check Node and npm in the VS Code terminal:

```powershell
node -v
npm -v
```

## 2. Open the project

1. Extract the ZIP file to a normal folder, for example `C:\Projects\SmartHospitalManagement`.
2. Open VS Code.
3. Select **File → Open Folder** and choose the extracted `smart-hospital-management-system` folder.
4. In VS Code, select **Terminal → New Terminal**.

Make sure the terminal is in the folder containing `package.json` and `server.ts`.

## 3. Install dependencies (first time only)

Run:

```powershell
npm install
```

Wait until installation finishes. An internet connection is required for this first installation.

## 4. Start the website

Run:

```powershell
npm run dev
```

Wait for the message that the server is running, then open this address in Chrome:

```text
http://localhost:3000
```

Keep the VS Code terminal open while using the website. To stop the server, press `Ctrl + C` in the terminal.

## 5. Database location

The live application database is `hospital.db` in the project root. The server creates it automatically. Do not delete this file if you want to keep registered patients and appointments. To reset the demo database, stop the server and delete `hospital.db`; it will be recreated on the next start. This permanently deletes the saved demo records.

## 6. Build check (optional)

To check the frontend production build, run:

```powershell
npm run build
```

To run the TypeScript check, run:

```powershell
npm run lint
```

## Troubleshooting

### `node:sqlite` is not found

Install Node.js 22.13 or newer, close VS Code completely, reopen it, and check `node -v` again.

### `npm` is not recognized

Install Node.js from the official Node.js website, then restart VS Code.

### Port 3000 is already in use

Close the other application using port 3000, then run `npm run dev` again.

### `Cannot find package` or module errors

Make sure the terminal is in the project root (the folder containing `package.json`) and run `npm install` again.

### Website is blank or does not load

Check the VS Code terminal for the first error, then check the browser developer console (press `F12`). Do not create a second `package.json`; use the one already included.

## Important note about Java and MySQL

The current web app is wired to the Express API and SQLite database. The `java-backend` folder and `database/HospitalDB.sql` are supplied as Java/MySQL reference files and are not automatically connected to the React website. If the college requirement is specifically Java + MySQL as the actual backend, that is a separate integration task: the API endpoints and frontend data calls must be migrated to Java/JDBC and MySQL.

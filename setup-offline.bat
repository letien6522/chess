@echo off
chcp 65001 >nul
echo === Cai dat ban offline cho ChessBot ===
where node >nul 2>nul || (echo Chua cai Node.js. Tai tai https://nodejs.org roi chay lai. & pause & exit /b 1)
if not exist node_modules (echo Dang cai thu vien... & call npm install)
call npm run setup
echo.
echo Xong. Chay game: npm start   -   Tao file .exe: npm run dist
pause

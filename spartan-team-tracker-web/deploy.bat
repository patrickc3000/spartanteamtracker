@echo off
echo Firebase Deployment Script
echo.

set NODE_PATH=C:\Program Files\nodejs\node.exe
set NPX=%NODE_PATH:node.exe=npx.cmd%

echo Step 1: Checking if you're logged in...
"%NPX%" firebase-tools@latest projects:list

echo.
echo If you saw your projects listed above, skip to step 3.
echo.
echo Step 2: If not logged in, run this command:
echo "%NPX%" firebase-tools@latest login
echo.
pause

echo Step 3: Deploying to Firebase Hosting...
"%NPX%" firebase-tools@latest deploy --only hosting

echo.
echo Deployment complete!
pause

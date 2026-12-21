@echo off
REM Sets up the Manim animator plugin on Windows: Python 3, manim, and (optional) MiKTeX for formulas.
where py >nul 2>nul || where python >nul 2>nul || winget install -e --id Python.Python.3.12 --accept-package-agreements --accept-source-agreements
where py >nul 2>nul && (py -m pip install --upgrade manim) || (python -m pip install --upgrade manim)
set /p TEX="Install MiKTeX for math formulas (about 1 GB over time)? [y/N] "
if /i "%TEX%"=="y" winget install -e --id MiKTeX.MiKTeX --accept-package-agreements --accept-source-agreements
echo.
echo Done. Restart npm run dev, then + ^> Skills ^& plugins ^> Manim ^> Check again.
pause

; Última pàgina de l'instal·lador: casella "Crea un accés directe a l'escriptori".
; electron-builder inclou aquest fitxer (package.json -> build.nsis.include).
!ifndef BUILD_UNINSTALLER
  !define MUI_FINISHPAGE_SHOWREADME
  !define MUI_FINISHPAGE_SHOWREADME_TEXT "Crea un accés directe a l'escriptori"
  !define MUI_FINISHPAGE_SHOWREADME_FUNCTION XoriguerClubDesktopShortcut
  Function XoriguerClubDesktopShortcut
    CreateShortCut "$DESKTOP\Xoriguer Club.lnk" "$INSTDIR\XoriguerClub.exe" "" "$INSTDIR\XoriguerClub.exe" 0
  FunctionEnd
!endif

; En desinstal·lar, també treu l'accés directe
!macro customUnInstall
  Delete "$DESKTOP\Xoriguer Club.lnk"
!macroend

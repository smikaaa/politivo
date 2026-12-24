#!/bin/sh
# Baut Politivo.exe für Windows, geht auch auf Linux und Mac. Braucht nur Go. Aufruf aus dem Projektordner: windows/bau.sh
cd "$(dirname "$0")" && cp ../update/politivo.update . && CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -trimpath -ldflags "-s -w -H windowsgui" -o ../Politivo.exe . && ls -la ../Politivo.exe

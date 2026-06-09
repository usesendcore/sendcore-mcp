@echo off
set SENDCORE_API_KEY=sc_7687695397930df980ba0c1839b69c3a9f0e54a6d23ef81c
set SENDCORE_API_URL=http://localhost:3000/api/v1
set GATEWAY_PORT=3003
cd /d C:\Users\ELITEBOOK\Documents\Mailer\sendcore-mcp-server
npx tsx src/index.ts --gateway-only

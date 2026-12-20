// Keep the cPanel entry point compatible with CommonJS launchers.
async function start() {
  const { createServer } = await import("node:http");
  const { default: next } = await import("next");
  const port = Number.parseInt(process.env.PORT || "3000", 10);
  const hostname = "0.0.0.0";
  const app = next({dev:false,hostname,port});
  await app.prepare();
  createServer(app.getRequestHandler()).listen(port,hostname,()=>{
    console.log("Next.js server listening on port "+port);
  });
}
start().catch(error=>{ console.error(error);process.exit(1); });

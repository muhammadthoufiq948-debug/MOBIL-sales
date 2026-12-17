const adminClients = new Set();

export function addAdminClient(res, user) {
  const client = { res, userId: user.id };
  adminClients.add(client);

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no'
  });

  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, time: new Date().toISOString() })}\n\n`);

  const heartbeat = setInterval(() => {
    try {
      res.write(`event: ping\ndata: ${JSON.stringify({ t: Date.now() })}\n\n`);
    } catch {
      clearInterval(heartbeat);
      adminClients.delete(client);
    }
  }, 25000);

  res.on('close', () => {
    clearInterval(heartbeat);
    adminClients.delete(client);
  });
}

export function broadcastAdminNotification(notification) {
  const payload = `event: new_order\ndata: ${JSON.stringify(notification)}\n\n`;
  for (const client of adminClients) {
    try {
      client.res.write(payload);
    } catch {
      adminClients.delete(client);
    }
  }
}

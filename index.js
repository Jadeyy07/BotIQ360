const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const bodyParser = require('body-parser');
const cors = require('cors');
const { sequelize, Robot, Telemetry, Evaluation } = require('./models');
const routes = require('./routes');
const { port } = require('./config');
const simManager = {};

function randomTelemetry(prevBattery=80) {
  const drop = Math.random()*3;
  const battery = Math.max(5, prevBattery - drop);
  const sensors = {
    lidar: { latency: Math.round(5 + Math.random()*60), ok: Math.random() > 0.05 },
    imu: { latency: Math.round(3 + Math.random()*40), ok: Math.random() > 0.02 },
    camera: { latency: Math.round(8 + Math.random()*120), ok: Math.random() > 0.1 }
  };
  return { battery: Number(battery.toFixed(2)), sensors };
}

async function startSim(io, robotId) {
  if (simManager[robotId]) return;
  let currentBattery = 90 + Math.random()*5;
  const interval = setInterval(async () => {
    try {
      const tdata = randomTelemetry(currentBattery);
      currentBattery = tdata.battery;
      const t = await Telemetry.create({ robotId, battery: tdata.battery, sensors: tdata.sensors });
      const evalResult = require('./evaluator').evaluateTelemetry({ battery: tdata.battery, sensors: tdata.sensors });
      const ev = await Evaluation.create({ robotId, score: evalResult.score, grade: evalResult.grade, details: evalResult.details });
      io.to(robotId).emit('telemetry', { telemetry: t, evaluation: ev });
      io.emit('telemetry:all', { robotId, telemetry: t, evaluation: ev });
    } catch (e) {
      console.error('sim error', e);
    }
  }, 5000);
  simManager[robotId] = { interval };
}

async function stopSim(robotId) {
  const s = simManager[robotId];
  if (s) { clearInterval(s.interval); delete simManager[robotId]; }
}

async function start() {
  const app = express();
  app.use(cors());
  app.use(bodyParser.json());
  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: '*' } });
  app.set('io', io);
  io.on('connection', (socket) => {
    console.log('socket connected', socket.id);
    socket.on('join-robot', (robotId) => socket.join(robotId));
    socket.on('disconnect', () => console.log('disconnect', socket.id));
  });
  app.use('/api', routes);
  app.post('/api/robots/:id/simulate/start', async (req, res) => {
    const id = req.params.id;
    await Robot.findOrCreate({ where: { id }, defaults: { name: id } });
    await startSim(app.get('io'), id);
    res.json({ ok: true, message: 'simulation started for ' + id });
  });
  app.post('/api/robots/:id/simulate/stop', async (req, res) => {
    const id = req.params.id;
    await stopSim(id);
    res.json({ ok: true, message: 'simulation stopped for ' + id });
  });
  await sequelize.authenticate();
  await sequelize.sync({ alter: true });
  server.listen(port, () => console.log(`BotIQ360 backend listening on ${port}`));
}
start().catch(err => { console.error(err); process.exit(1); });

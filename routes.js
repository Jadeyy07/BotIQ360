const express = require('express');
const router = express.Router();
const { Robot, Telemetry, Evaluation } = require('./models');
const { evaluateTelemetry } = require('./evaluator');
router.get('/ping', (req, res) => res.json({ ok: true }));
router.post('/robots/:id', async (req, res) => { const id = req.params.id; const { name, meta } = req.body || {}; const [robot] = await Robot.upsert({ id, name, meta }, { returning: true }); res.json({ ok: true, robot }); });
router.post('/robots/:id/telemetry', async (req, res) => { const id = req.params.id; const { battery, sensors } = req.body || {}; if (battery == null || sensors == null) return res.status(400).json({ error: 'battery and sensors required' }); const t = await Telemetry.create({ robotId: id, battery, sensors }); const evalResult = evaluateTelemetry({ battery, sensors }); const ev = await Evaluation.create({ robotId: id, score: evalResult.score, grade: evalResult.grade, details: evalResult.details }); const io = req.app.get('io'); if (io) { io.to(id).emit('telemetry', { telemetry: t, evaluation: ev }); io.emit('telemetry:all', { robotId: id, telemetry: t, evaluation: ev }); } res.json({ ok: true, telemetry: t, evaluation: ev }); });
router.get('/robots/:id/evaluations', async (req, res) => { const id = req.params.id; const list = await Evaluation.findAll({ where: { robotId: id }, order: [['createdAt','DESC']], limit: 20 }); res.json(list); });
module.exports = router;

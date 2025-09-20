function evaluateTelemetry(telemetry) {
  const battery = Number(telemetry.battery ?? 0);
  const sensorEntries = Object.entries(telemetry.sensors || {});
  let avgLatency = 0;
  let okCount = 0;
  if (sensorEntries.length > 0) {
    avgLatency = sensorEntries.reduce((acc, [k, v]) => acc + (v.latency || 0), 0) / sensorEntries.length;
    okCount = sensorEntries.filter(([k,v]) => v.ok).length;
  }
  const batteryScore = Math.max(0, Math.min(100, battery));
  const latencyScore = Math.max(0, 100 - (avgLatency / 2));
  const sensorOkScore = sensorEntries.length ? (okCount / sensorEntries.length) * 100 : 0;
  const score = (batteryScore * 0.4) + (latencyScore * 0.35) + (sensorOkScore * 0.25);
  let grade = 'UNKNOWN';
  if (score >= 85) grade = 'A';
  else if (score >= 70) grade = 'B';
  else if (score >= 50) grade = 'C';
  else grade = 'D';
  return { score: Number(score.toFixed(2)), grade, details: { batteryScore, latencyScore: Number(latencyScore.toFixed(2)), sensorOkScore, avgLatency } };
}
module.exports = { evaluateTelemetry };

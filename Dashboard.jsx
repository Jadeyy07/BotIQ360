import React, { useEffect, useState } from 'react'
import { io } from 'socket.io-client'
const API = import.meta.env.VITE_API_URL || 'http://localhost:4000'
const socket = io(API, { transports: ['websocket', 'polling'] })
function colorForBattery(b){ if (b>=80) return {label:'Good', cls:'good'}; if (b>=50) return {label:'Warning', cls:'warn'}; return {label:'Bad', cls:'bad'} }
export default function Dashboard(){
  const [events, setEvents] = useState([])
  const [robots, setRobots] = useState({})
  useEffect(()=>{
    socket.on('connect', ()=> console.log('socket connected'))
    socket.on('telemetry:all', payload => {
      setEvents(prev => [payload, ...prev].slice(0,50))
      setRobots(prev=>({ ...prev, [payload.robotId]: payload }))
    })
    return ()=>{ socket.off('telemetry:all') }
  },[])
  const startSim = async (id)=>{ await fetch(`${API}/api/robots/${id}/simulate/start`, { method:'POST' }) }
  const stopSim = async (id)=>{ await fetch(`${API}/api/robots/${id}/simulate/stop`, { method:'POST' }) }
  return (
    <div>
      <div className="grid">
        <div className="card"><div className="row"><div className="small">Connected Robots</div><div className="big">{Object.keys(robots).length}</div></div><div className="small" style={{marginTop:8}}>Start simulations to populate the dashboard.</div></div>
        <div className="card"><div className="row"><div className="small">Latest Battery</div><div className="big">{events[0]?.telemetry?.battery ?? '—'}%</div></div><div className="small" style={{marginTop:8}}>Realtime battery readings from robots.</div></div>
        <div className="card"><div className="row"><div className="small">Overall Health</div><div className="big">{events[0]?.evaluation?.grade ?? '—'}</div></div><div className="small" style={{marginTop:8}}>Grade computed from battery & sensor responsiveness.</div></div>
      </div>
      <div style={{display:'flex',gap:18,marginTop:18}}>
        <div style={{flex:1}} className="card">
          <div className="row"><div className="small">Robots</div><div style={{display:'flex',gap:8}}>
            <button onClick={()=>startSim('robot-001')}>Start robot-001</button>
            <button onClick={()=>stopSim('robot-001')}>Stop</button>
          </div></div>
          <div style={{marginTop:12}}>
            {Object.keys(robots).length===0 && <div className="small">No robots yet — start a simulation.</div>}
            {Object.entries(robots).map(([id, data])=>{
              const b = data.telemetry.battery
              const bat = colorForBattery(b)
              return (
                <div key={id} style={{marginTop:12,padding:10,borderRadius:8,background:'rgba(11,103,255,0.02)'}}>
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}><div style={{fontWeight:700}}>{id}</div><div className={`small ${bat.cls}`}>{bat.label} · {data.evaluation.grade}</div></div>
                  <div style={{marginTop:10}} className="batt-wrap"><div className="batt-bar"><div className="batt-fill" style={{width: Math.max(6, data.telemetry.battery)+'%'}}></div></div><div className="batt-val">{data.telemetry.battery}%</div></div>
                  <div className="sensor-list">{Object.entries(data.telemetry.sensors).map(([k,v])=>{ const cls = v.ok ? 'good' : (v.latency>80 ? 'bad' : 'warn'); return <div className="sensor" key={k}><div className="name">{k}</div><div className={`status ${cls}`}>{v.ok ? 'OK' : 'ISSUE'} · {v.latency}ms</div></div> })}</div>
                </div>
              )
            })}
          </div>
        </div>
        <div style={{width:420}} className="card"><div className="row"><div className="small">Recent Events</div><div className="small">{events.length}</div></div><div className="events">{events.map((e, i)=> (<div key={i} className="event"><div style={{display:'flex',justifyContent:'space-between'}}><div style={{fontWeight:700}}>{e.robotId}</div><div className="small">{new Date(e.telemetry.receivedAt).toLocaleTimeString()}</div></div><div className="small" style={{marginTop:6}}>Battery: {e.telemetry.battery}% · Eval: {e.evaluation.score} ({e.evaluation.grade})</div></div>))}</div></div>
      </div>
    </div>
  )
}

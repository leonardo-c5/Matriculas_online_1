import { useState, useEffect } from 'react';
import './DashboardAdminPremium.css';
import { useNavigate } from 'react-router-dom';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LabelList } from 'recharts';
import { authFetch } from '../../utils/authFetch';
import { Home, Users, UserPlus, FileText, FileBarChart, Settings, Search, Bell, CheckCircle, AlertCircle, Clock, Layers, Calendar, Shield, Activity, Folder, X, Printer, BarChart2, LogOut, ArrowUpRight, GraduationCap, RefreshCw, ClipboardCheck, Link2, Check, Ban, ChevronRight, FileCheck2, CalendarDays, Download, ShieldCheck, ClipboardList, FileSearch, UserRound, CheckCircle2, FolderOpen, Info, AlertTriangle, Files, LockKeyhole, Sun, Moon, Pencil, Plus, SlidersHorizontal, Building2 } from 'lucide-react';

// Donut reutilizable: el total y el desglose siguen siendo legibles aunque un solo estado represente el 100%.
function GraficoEstados({ data, total, altura = 230 }) {
  const datosPresentes = data.filter(item => Number(item.value) > 0);

  return (
    <div className="slg-insights" aria-label="Distribución de solicitudes por estado">
      <div className="slg-insights-chart">
        {total > 0 ? (
          <>
            <ResponsiveContainer width="100%" height={altura}>
              <PieChart>
                <Pie
                  data={datosPresentes}
                  cx="50%"
                  cy="50%"
                  innerRadius={72}
                  outerRadius={95}
                  paddingAngle={datosPresentes.length > 1 ? 3 : 0}
                  dataKey="value"
                  nameKey="name"
                  stroke="none"
                  isAnimationActive={false}
                >
                  {datosPresentes.map(item => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(cantidad, nombre) => [`${cantidad} solicitud(es)`, nombre]}
                  contentStyle={{ borderRadius: 10, borderColor: '#dce5f1', fontSize: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="slg-insights-center" aria-hidden="true">
              <strong>{total}</strong>
              <span>{total === 1 ? 'solicitud' : 'solicitudes'}</span>
            </div>
          </>
        ) : (
          <div className="slg-insights-empty">Sin solicitudes registradas</div>
        )}
      </div>
      <div className="slg-insights-list">
        {data.map(item => (
          <div className="slg-insights-item" key={item.name}>
            <span className="slg-insights-swatch" style={{ backgroundColor: item.color }} aria-hidden="true" />
            <span className="slg-insights-name">{item.name}</span>
            <strong>{item.value}</strong>
            <span className="slg-insights-percentage">
              {total > 0 ? Math.round(item.value * 100 / total) : 0}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const inputModal = {
  width: '100%', boxSizing: 'border-box', padding: 12,
  border: '1px solid #cbd5e1', borderRadius: 9, background: '#fff', color: '#10213d'
};

const ESTILOS_AULAS = `
/* Sección Grados y secciones — estilos aislados del dashboard */
.slg-aulas { color:#112443; }
.slg-aulas *, .slg-aulas *::before, .slg-aulas *::after { box-sizing:border-box; }
.slg-aulas button, .slg-aulas input, .slg-aulas select { font:inherit; }
.slg-aulas button:focus-visible, .slg-aulas input:focus-visible, .slg-aulas select:focus-visible { outline:3px solid #94bdf7; outline-offset:2px; }
.slg-aulas-hero { position:relative; overflow:hidden; border-radius:22px; background:linear-gradient(112deg,#101f38 0%,#173965 100%); color:white; padding:34px 36px; display:flex; justify-content:space-between; align-items:center; gap:28px; border:1px solid #28496c; }
.slg-aulas-hero::after { content:""; position:absolute; right:-80px; top:-120px; width:320px; height:320px; border-radius:50%; border:1px solid rgba(225,191,129,.14); box-shadow:0 0 0 45px rgba(255,255,255,.025),0 0 0 90px rgba(255,255,255,.018); pointer-events:none; }
.slg-aulas-kicker { display:flex; align-items:center; gap:9px; font-weight:800; letter-spacing:1.7px; font-size:11px; color:#e6bb76; }
.slg-aulas-hero h1 { font-size:clamp(25px,3vw,34px); line-height:1.15; margin:11px 0 9px; font-weight:800; letter-spacing:-.8px; }
.slg-aulas-hero p { margin:0; color:#bfcde1; line-height:1.65; font-size:14px; max-width:550px; }
.slg-aulas-hero-badge { position:relative; z-index:1; flex-shrink:0; display:flex; align-items:center; gap:10px; padding:12px 17px; border-radius:11px; border:1px solid rgba(228,194,139,.24); background:rgba(255,255,255,.07); color:#f3dec0; font-size:12px; font-weight:800; }
.slg-aulas-stats { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:14px; margin-top:19px; }
.slg-aulas-stat { border:1px solid #e0e8f3; border-radius:16px; background:white; padding:20px 18px; display:flex; align-items:center; gap:15px; min-width:0; box-shadow:0 8px 22px rgba(16,33,61,.035); }
.slg-aulas-stat-icon { width:46px; height:46px; border-radius:12px; display:grid; flex-shrink:0; place-items:center; background:#eaf1ff; color:#2456b9; }
.slg-aulas-stat-icon.is-sun { background:#fff2d9; color:#ac690e; }
.slg-aulas-stat-icon.is-moon { background:#edf0ff; color:#5258c5; }
.slg-aulas-stat-icon.is-pending { background:#f5f0e9; color:#ac7d3d; }
.slg-aulas-stat small { display:block; color:#7788a0; font-size:12px; font-weight:650; }
.slg-aulas-stat strong { display:block; color:#10213d; font-size:28px; line-height:1.2; margin-top:3px; letter-spacing:-.7px; }
.slg-aulas-board { margin-top:21px; border:1px solid #e0e7f2; background:#fff; border-radius:20px; box-shadow:0 10px 28px rgba(16,33,61,.035); overflow:hidden; }
.slg-aulas-board-header { display:flex; align-items:center; justify-content:space-between; gap:20px; flex-wrap:wrap; padding:25px 28px 21px; border-bottom:1px solid #eef1f6; }
.slg-aulas-overline { font-size:11px; letter-spacing:1.4px; font-weight:800; color:#ad7831; }
.slg-aulas-board-header h2 { margin:7px 0 5px; font-size:23px; letter-spacing:-.5px; }
.slg-aulas-board-header p { margin:0; color:#697b96; font-size:13px; }
.slg-aulas-cta { background:#10213d; color:white; border:0; border-radius:11px; padding:13px 17px; font-size:13px; font-weight:800; display:inline-flex; align-items:center; gap:9px; cursor:pointer; white-space:nowrap; }
.slg-aulas-cta:hover { background:#19375d; }
.slg-aulas-periodo { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:14px; padding:17px 28px; background:#f8fafc; border-bottom:1px solid #e6edf5; }
.slg-aulas-periodo strong { display:block; font-size:13px; font-weight:800; color:#102744; }
.slg-aulas-periodo span { display:block; margin-top:5px; font-size:12px; color:#7286a0; }
.slg-aulas-periodo select { min-width:250px; max-width:100%; height:44px; border:1px solid #d4e0ee; border-radius:10px; background:white; color:#1b3b5e; padding:0 12px; font-weight:750; font-size:13px; }
.slg-aulas-periodo-aviso { display:flex; align-items:center; gap:9px; padding:12px 28px; background:#fff8e9; color:#886024; border-bottom:1px solid #f3dfbb; font-size:12px; }
.slg-aulas-periodo-aviso svg { flex-shrink:0; }
.slg-aulas-cta:disabled, .slg-aulas-edit:disabled { opacity:.5; cursor:not-allowed; }
.slg-aulas-filters { padding:20px 28px; background:#fcfdff; display:flex; flex-wrap:wrap; gap:12px; border-bottom:1px solid #eef1f6; }
.slg-aulas-search { flex:1 1 225px; min-width:195px; position:relative; }
.slg-aulas-search svg { position:absolute; left:13px; top:50%; transform:translateY(-50%); color:#8295ae; pointer-events:none; }
.slg-aulas-search input { width:100%; height:44px; border-radius:10px; border:1px solid #dce5f1; background:white; padding:0 13px 0 39px; color:#112443; font-size:13px; }
.slg-aulas-filters select { height:44px; border-radius:10px; border:1px solid #dce5f1; background:white; padding:0 33px 0 13px; min-width:155px; color:#223a57; font-size:13px; font-weight:650; }
.slg-aulas-summary { padding:17px 28px 0; display:flex; flex-wrap:wrap; gap:12px; justify-content:space-between; align-items:center; color:#7588a2; font-size:12px; }
.slg-aulas-cards { display:grid; grid-template-columns:repeat(auto-fit,minmax(256px,1fr)); gap:17px; padding:21px 28px 28px; }
.slg-aulas-card { border:1px solid #e1e8f2; border-radius:16px; background:#fff; overflow:hidden; transition:border-color .15s,box-shadow .15s,transform .15s; }
.slg-aulas-card:hover { transform:translateY(-2px); border-color:#c2d2e9; box-shadow:0 14px 30px rgba(16,33,61,.07); }
.slg-aulas-card-top { padding:20px 19px 17px; display:flex; align-items:flex-start; justify-content:space-between; gap:10px; }
.slg-aulas-card-overline { display:block; font-size:10px; font-weight:800; letter-spacing:1.3px; color:#8394ac; }
.slg-aulas-card h3 { font-size:20px; letter-spacing:-.4px; margin:6px 0 0; }
.slg-aulas-shift { border-radius:99px; padding:7px 10px; font-size:11px; font-weight:800; display:flex; gap:5px; align-items:center; white-space:nowrap; }
.slg-aulas-shift.is-morning { background:#fff3df; color:#93610d; }
.slg-aulas-shift.is-afternoon { background:#ecedff; color:#4b4bb2; }
.slg-aulas-shift.is-undefined { background:#f1f4f9; color:#71819b; }
.slg-aulas-card-center { background:#f8faff; margin:0 15px; padding:18px 16px; border-radius:12px; display:flex; justify-content:space-between; align-items:end; gap:12px; }
.slg-aulas-card-center strong { font-size:27px; letter-spacing:-.8px; }
.slg-aulas-card-center small { font-size:11px; color:#7c8da5; font-weight:650; display:block; margin-bottom:7px; }
.slg-aulas-card-center span { color:#62758d; font-size:12px; }
.slg-aulas-progress { margin:17px 19px 9px; border-radius:20px; height:8px; background:#e9eef6; overflow:hidden; }
.slg-aulas-progress span { display:block; height:100%; background:#24876c; border-radius:20px; max-width:100%; transition:width .2s ease; }
.slg-aulas-progress span.is-warning { background:#d79a31; }
.slg-aulas-progress span.is-full { background:#d05256; }
.slg-aulas-occupancy { display:flex; justify-content:space-between; padding:0 19px 18px; font-size:11px; color:#7788a0; }
.slg-aulas-card-bottom { border-top:1px solid #edf1f6; padding:13px 19px; display:flex; align-items:center; justify-content:space-between; gap:10px; }
.slg-aulas-card-bottom small { font-size:11px; color:#8795aa; }
.slg-aulas-edit { border:1px solid #cbd9eb; background:white; color:#204975; display:flex; align-items:center; gap:6px; border-radius:9px; font-size:12px; font-weight:800; padding:9px 13px; cursor:pointer; }
.slg-aulas-edit:hover { background:#f3f7fd; }
.slg-aulas-empty { grid-column:1/-1; padding:48px 18px; text-align:center; color:#7b8ea9; }
.slg-aulas-empty svg { display:block; margin:0 auto 10px; }
.slg-aulas-empty h3 { margin:8px 0; color:#1e3352; }
.slg-aulas-empty p { margin:0; font-size:13px; }
.slg-aulas-note { display:flex; gap:10px; margin-top:15px; border:1px solid #dce5f3; border-radius:12px; padding:14px 17px; background:#f7faff; color:#586b87; font-size:12px; line-height:1.55; }
.slg-aulas-note svg { flex-shrink:0; }
.slg-aulas-alert { display:flex; align-items:start; gap:10px; border:1px solid #f2b4b5; background:#fff6f6; color:#a02c30; padding:13px 16px; border-radius:12px; margin-top:13px; font-size:13px; }
.slg-aulas-alert.is-success { background:#ecfaf3; border-color:#b4e5d1; color:#116f54; }
.slg-aulas-overlay { position:fixed; inset:0; z-index:90; background:rgba(8,19,38,.65); backdrop-filter:blur(5px); display:flex; align-items:center; justify-content:center; padding:20px; }
.slg-aulas-dialog { background:white; border:1px solid #e3e9f2; border-radius:20px; width:min(100%,600px); max-height:min(90vh,850px); overflow:hidden; box-shadow:0 30px 85px rgba(7,22,44,.29); display:flex; flex-direction:column; }
.slg-aulas-dialog-header { flex-shrink:0; padding:25px 30px 21px; border-bottom:1px solid #edf1f6; display:flex; justify-content:space-between; gap:20px; }
.slg-aulas-dialog-header h2 { margin:8px 0 5px; font-size:25px; letter-spacing:-.6px; }
.slg-aulas-dialog-header p { margin:0; font-size:13px; color:#6a7d95; line-height:1.5; }
.slg-aulas-close { width:39px; height:39px; border:0; background:#f2f5f9; color:#475e7a; display:grid; place-items:center; border-radius:11px; flex-shrink:0; cursor:pointer; }
.slg-aulas-dialog-form { min-height:0; display:flex; flex-direction:column; }
.slg-aulas-dialog-fields { padding:25px 30px; overflow:auto; display:grid; grid-template-columns:1fr 1fr; gap:19px; }
.slg-aulas-dialog-fields > .slg-aulas-alert { grid-column:1/-1; margin:0; }
.slg-aulas-field { display:flex; flex-direction:column; gap:8px; }
.slg-aulas-field.is-full { grid-column:1/-1; }
.slg-aulas-field label { font-size:12px; font-weight:800; color:#274061; }
.slg-aulas-field input, .slg-aulas-field select { border:1px solid #d3ddea; border-radius:10px; height:45px; padding:0 12px; width:100%; background:white; color:#142b4b; font-size:13px; }
.slg-aulas-field input:disabled, .slg-aulas-field select:disabled { background:#f5f7fa; color:#6a7b91; cursor:not-allowed; }
.slg-aulas-field-note { color:#8292a8; font-size:11px; line-height:1.4; }
.slg-aulas-dialog-warning { display:flex; align-items:start; gap:11px; padding:14px; background:#fff8ea; border:1px solid #f4dfb9; border-radius:11px; color:#886022; font-size:12px; line-height:1.5; grid-column:1/-1; }
.slg-aulas-dialog-warning svg { flex-shrink:0; }
.slg-aulas-dialog-footer { flex-shrink:0; display:flex; gap:10px; justify-content:flex-end; padding:19px 30px; border-top:1px solid #edf1f6; }
.slg-aulas-cancel { border:1px solid #d2dceb; background:white; color:#243e5d; padding:12px 18px; font-size:13px; font-weight:750; border-radius:10px; cursor:pointer; }
.slg-aulas-save { background:#112744; color:white; border:0; padding:12px 20px; font-size:13px; font-weight:800; border-radius:10px; cursor:pointer; }
.slg-aulas-save:disabled { opacity:.5; cursor:not-allowed; }
@media(max-width:1200px){ .slg-aulas-stats{grid-template-columns:repeat(2,minmax(0,1fr));} }
@media(max-width:680px){ .slg-aulas-hero{padding:24px 20px;} .slg-aulas-hero-badge{display:none;} .slg-aulas-stats{grid-template-columns:repeat(2,minmax(0,1fr));} .slg-aulas-stat{padding:15px 12px;} .slg-aulas-stat-icon{width:38px;height:38px;} .slg-aulas-stat strong{font-size:23px;} .slg-aulas-board-header,.slg-aulas-filters,.slg-aulas-periodo{padding:18px;}.slg-aulas-periodo select{min-width:0;width:100%;} .slg-aulas-summary{padding:16px 18px 0;} .slg-aulas-cards{padding:15px 18px 22px;grid-template-columns:minmax(0,1fr);} .slg-aulas-dialog-fields{grid-template-columns:1fr;padding:22px;} .slg-aulas-field.is-full{grid-column:auto;} .slg-aulas-dialog-header,.slg-aulas-dialog-footer{padding:19px 22px;} .slg-aulas-dialog-header h2{font-size:21px;} }
@media(max-width:380px){ .slg-aulas-stats{grid-template-columns:minmax(0,1fr);} }
`;


const ESTILOS_DOCUMENTOS = `
.slg-docs { color:#10213d; }
.slg-docs *, .slg-docs *::before, .slg-docs *::after { box-sizing:border-box; }
.slg-docs button,.slg-docs input,.slg-docs select,.slg-docs textarea { font:inherit; }
.slg-docs button:focus-visible,.slg-docs input:focus-visible,.slg-docs select:focus-visible,.slg-docs textarea:focus-visible {outline:3px solid #90b9f3;outline-offset:2px;}
.slg-docs-hero { padding:30px 32px;border-radius:19px;background:linear-gradient(115deg,#101d35,#173d69);border:1px solid #254b77;color:#fff;display:flex;justify-content:space-between;align-items:center;gap:18px;}
.slg-docs-overline{font-size:11px;font-weight:800;letter-spacing:1.8px;color:#efbe73;display:flex;align-items:center;gap:7px;}
.slg-docs-hero h1{font-size:clamp(23px,3vw,33px);margin:10px 0 7px;letter-spacing:-.8px;}
.slg-docs-hero p{color:#c3d1e5;font-size:13px;margin:0;line-height:1.7;max-width:650px;}
.slg-docs-hero-mark{height:58px;width:58px;border-radius:14px;display:grid;place-items:center;background:rgba(255,255,255,.08);border:1px solid rgba(239,190,115,.38);color:#efbe73;flex-shrink:0;}
.slg-docs-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-top:17px;}
.slg-docs-stat{background:white;border:1px solid #e1e8f2;border-radius:14px;padding:18px;display:flex;align-items:center;gap:13px;min-width:0;}
.slg-docs-stat-icon{width:43px;height:43px;display:grid;place-items:center;border-radius:11px;background:#eaf1ff;color:#2b5cba;flex-shrink:0;}
.slg-docs-stat-icon.is-good{background:#e5f8ee;color:#158565;}.slg-docs-stat-icon.is-warn{background:#fff1db;color:#9f691b;}.slg-docs-stat-icon.is-bad{background:#ffeded;color:#b54545;}
.slg-docs-stat span{font-size:11px;color:#7a8ba6;display:block;font-weight:700;}.slg-docs-stat strong{display:block;font-size:25px;letter-spacing:-.5px;margin-top:3px;}
.slg-docs-board{background:#fff;border:1px solid #e0e8f4;border-radius:18px;margin-top:18px;overflow:hidden;box-shadow:0 9px 28px rgba(15,36,64,.035);}
.slg-docs-board-head{display:flex;justify-content:space-between;align-items:center;gap:15px;flex-wrap:wrap;padding:22px 25px;border-bottom:1px solid #eef1f6;}
.slg-docs-board-head h2{font-size:20px;margin:0 0 6px;letter-spacing:-.3px;}.slg-docs-board-head p{color:#7a8da5;font-size:12px;margin:0;}
.slg-docs-refresh{display:inline-flex;gap:8px;align-items:center;border:1px solid #cfdded;background:#fff;padding:11px 14px;border-radius:10px;color:#254d81;cursor:pointer;font-weight:800;font-size:12px;}
.slg-docs-refresh:disabled{opacity:.6;cursor:wait;}
.slg-docs-filters{display:flex;gap:12px;flex-wrap:wrap;padding:16px 25px;border-bottom:1px solid #edf2f8;background:#fcfdff;}
.slg-docs-filters input{border:1px solid #d7e2f0;background:#fff;border-radius:10px;flex:1 1 240px;min-width:170px;height:43px;padding:0 13px;font-size:13px;color:#153354;}
.slg-docs-filters select{border:1px solid #d7e2f0;background:#fff;border-radius:10px;min-width:170px;padding:0 12px;font-size:13px;color:#153354;}
.slg-docs-feedback{margin:17px 25px 0;padding:12px 15px;background:#fff3f1;border:1px solid #fac3bd;border-radius:10px;color:#ae3833;font-size:13px;display:flex;gap:9px;align-items:flex-start;}
.slg-docs-feedback.is-ok{background:#eaf8f0;border-color:#aee4c8;color:#17714e;}
.slg-docs-count{font-size:12px;color:#8697ae;padding:14px 25px 0;}
.slg-docs-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;padding:19px 25px 26px;}
.slg-docs-item{border:1px solid #e0e8f3;border-radius:15px;padding:19px;min-width:0;display:flex;flex-direction:column;gap:16px;transition:box-shadow .17s,border-color .17s;}
.slg-docs-item:hover{border-color:#c4d5eb;box-shadow:0 10px 25px rgba(20,40,75,.045);}
.slg-docs-item-top{display:flex;gap:13px;align-items:flex-start;justify-content:space-between;}
.slg-docs-item-icon{display:grid;place-items:center;height:43px;width:43px;border-radius:12px;background:#eff5ff;color:#2d5caa;flex-shrink:0;}
.slg-docs-item-name{font-weight:850;font-size:15px;line-height:1.4;overflow-wrap:anywhere;}
.slg-docs-item-student{font-size:12px;color:#61758f;margin-top:4px;}
.slg-docs-tag{font-size:10px;white-space:nowrap;font-weight:800;padding:7px 10px;border-radius:100px;}
.slg-docs-tag.is-good{background:#def7e9;color:#086a4a;}.slg-docs-tag.is-warn{background:#fff0d9;color:#98601b;}.slg-docs-tag.is-bad{background:#fee9e9;color:#ad4141;}.slg-docs-tag.is-neutral{background:#eff3f8;color:#536785;}
.slg-docs-item-info{display:flex;gap:8px;align-items:center;font-size:12px;color:#60758e;line-height:1.5;overflow-wrap:anywhere;}
.slg-docs-item-info svg{flex-shrink:0;}
.slg-docs-item-note{background:#fff8eb;color:#90631d;padding:10px 12px;font-size:12px;border-radius:9px;line-height:1.5;}
.slg-docs-item-actions{display:flex;justify-content:space-between;gap:11px;align-items:center;border-top:1px solid #edf1f6;padding-top:14px;margin-top:auto;}
.slg-docs-item-actions small{font-size:11px;color:#8795aa;}
.slg-docs-review{background:#102c50;color:#fff;border:0;border-radius:10px;padding:10px 15px;font-size:12px;font-weight:800;display:flex;gap:7px;align-items:center;cursor:pointer;}
.slg-docs-empty{grid-column:1/-1;text-align:center;padding:43px 18px;color:#7d8da3;}.slg-docs-empty h3{color:#233f5d;margin:10px 0 6px;}
.slg-docs-overlay{position:fixed;inset:0;z-index:120;display:flex;justify-content:center;align-items:center;background:rgba(9,20,38,.67);backdrop-filter:blur(5px);padding:16px;}
.slg-docs-dialog{width:min(100%,650px);max-height:90vh;display:flex;flex-direction:column;background:#fff;border-radius:19px;overflow:hidden;box-shadow:0 30px 85px rgba(5,18,39,.3);}
.slg-docs-dialog-header{flex-shrink:0;padding:23px 27px 20px;border-bottom:1px solid #eaf0f7;display:flex;justify-content:space-between;gap:15px;}
.slg-docs-dialog-header h2{font-size:24px;margin:7px 0 5px;letter-spacing:-.4px;}.slg-docs-dialog-header p{font-size:12px;color:#73849d;margin:0;}
.slg-docs-dialog-close{border:0;border-radius:10px;background:#f1f5f9;color:#38526f;height:38px;width:38px;display:grid;place-items:center;flex-shrink:0;cursor:pointer;}
.slg-docs-dialog-body{padding:23px 27px;overflow-y:auto;min-height:0;display:flex;flex-direction:column;gap:17px;}
.slg-docs-file-details{background:#f6f9fe;border:1px solid #e1eafa;padding:17px;border-radius:12px;display:flex;gap:13px;align-items:center;}
.slg-docs-file-details strong{font-size:15px;display:block;overflow-wrap:anywhere;}.slg-docs-file-details span{font-size:12px;color:#677f9c;display:block;margin-top:5px;}
.slg-docs-warning{border:1px solid #f3d9aa;background:#fff8ec;border-radius:11px;padding:13px;display:flex;gap:10px;line-height:1.55;color:#8c5c18;font-size:12px;}
.slg-docs-download{display:inline-flex;justify-content:center;align-items:center;gap:9px;padding:11px 16px;color:#244c88;background:white;border:1px solid #bfcfe4;border-radius:10px;font-weight:800;font-size:12px;cursor:pointer;align-self:flex-start;}
.slg-docs-download:disabled{opacity:.5;cursor:not-allowed;}
.slg-docs-field-label{font-size:12px;font-weight:850;color:#23405f;}
.slg-docs-check{display:flex;gap:10px;align-items:flex-start;padding:14px;border:1px solid #e0e8f4;border-radius:11px;font-size:12px;color:#3c506b;line-height:1.55;cursor:pointer;}
.slg-docs-check input{margin-top:2px;accent-color:#126f57;}
.slg-docs-radio-row{display:flex;flex-wrap:wrap;gap:9px;}
.slg-docs-radio-row label{border:1px solid #d5e2f1;border-radius:10px;padding:11px 15px;font-size:12px;font-weight:800;display:flex;align-items:center;gap:7px;cursor:pointer;}
.slg-docs-radio-row label.is-selected{background:#ecf3ff;border-color:#a4bde7;color:#194681;}
.slg-docs-dialog textarea{resize:vertical;width:100%;border-radius:10px;border:1px solid #d5dfed;min-height:95px;padding:12px;color:#19304e;font-size:13px;}
.slg-docs-dialog-footer{display:flex;justify-content:flex-end;gap:10px;padding:17px 27px;flex-shrink:0;border-top:1px solid #eaf0f7;}
.slg-docs-cancel{background:white;border:1px solid #cfd9e8;border-radius:10px;padding:11px 17px;font-size:13px;font-weight:800;color:#36506b;cursor:pointer;}
.slg-docs-save{background:#112743;border:0;border-radius:10px;padding:11px 19px;font-size:13px;font-weight:800;color:#fff;cursor:pointer;}
.slg-docs-save:disabled{background:#a2aec1;cursor:not-allowed;}
@media(max-width:1080px){.slg-docs-stats{grid-template-columns:repeat(2,minmax(0,1fr));}}
@media(max-width:760px){.slg-docs-hero{padding:24px;}.slg-docs-grid{grid-template-columns:1fr;}.slg-docs-board-head,.slg-docs-filters,.slg-docs-grid,.slg-docs-dialog-header,.slg-docs-dialog-footer{padding-left:18px;padding-right:18px;}.slg-docs-dialog-body{padding:18px;}}
@media(max-width:430px){.slg-docs-stats{grid-template-columns:1fr;}.slg-docs-hero-mark{display:none;}.slg-docs-dialog-footer{flex-wrap:wrap;}.slg-docs-dialog-footer button{flex:1;}}
`;

const ESTILOS_ADMIN_OPERACIONES = `
.slg-ops {color:#112746; display:flex; flex-direction:column; gap:18px;}
.slg-ops * {box-sizing:border-box;}
.slg-ops-hero {background:linear-gradient(114deg,#0d1d36,#193f6c);border:1px solid #234972;border-radius:20px;padding:30px 32px;color:white;display:flex;justify-content:space-between;align-items:center;gap:20px;}
.slg-ops-hero small {font-size:10px;font-weight:850;letter-spacing:1.7px;color:#efc47d;}
.slg-ops-hero h1 {font-size:clamp(24px,3vw,32px);margin:11px 0 9px;letter-spacing:-.65px;}
.slg-ops-hero p {color:#c6d5e7;font-size:13px;line-height:1.6;margin:0;max-width:640px;}
.slg-ops-hero-mark {width:65px;height:65px;flex-shrink:0;display:grid;place-items:center;color:#efc47d;border:1px solid #597087;border-radius:16px;background:#ffffff12;}
.slg-ops-metrics {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;}
.slg-ops-metric {border:1px solid #dde6f1;background:white;border-radius:15px;padding:18px 20px;display:flex;align-items:center;gap:13px;min-width:0;}
.slg-ops-metric svg {flex-shrink:0;color:#2d61b3;}
.slg-ops-metric small {display:block;color:#6c819e;font-size:12px;font-weight:650;}
.slg-ops-metric strong {display:block;font-size:27px;margin-top:4px;letter-spacing:-.8px;color:#102543;}
.slg-ops-board {background:white;border:1px solid #dfe7f1;border-radius:19px;overflow:hidden;box-shadow:0 9px 28px #132f4f08;}
.slg-ops-board-head {padding:22px 26px;display:flex;align-items:center;justify-content:space-between;gap:15px;flex-wrap:wrap;border-bottom:1px solid #ebf0f6;}
.slg-ops-board-head h2 {font-size:21px;margin:0 0 5px;letter-spacing:-.3px;}
.slg-ops-board-head p {font-size:12px;color:#7589a3;margin:0;line-height:1.5;}
.slg-ops-toolbar {padding:18px 26px;display:flex;align-items:center;gap:11px;flex-wrap:wrap;background:#fbfcfe;border-bottom:1px solid #edf1f6;}
.slg-ops-toolbar input,.slg-ops-toolbar select {background:white;border:1px solid #d7e2ef;color:#243d5c;border-radius:10px;height:43px;padding:0 13px;font-size:13px;}
.slg-ops-toolbar input {flex:1 1 260px;min-width:180px;}
.slg-ops-toolbar select {min-width:155px;}
.slg-ops-button {border:1px solid #ccd9eb;background:white;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:11px 15px;color:#204b80;font-size:12px;font-weight:800;cursor:pointer;min-height:42px;}
.slg-ops-button:disabled {opacity:.55;cursor:not-allowed;}
.slg-ops-button.dark {color:white;background:#102744;border-color:#102744;}
.slg-ops-button:focus-visible,.slg-ops-toolbar input:focus-visible,.slg-ops-toolbar select:focus-visible{outline:3px solid #98c1fc;outline-offset:2px;}
.slg-ops-table-wrap {overflow-x:auto;}
.slg-ops-table {width:100%;min-width:800px;border-collapse:collapse;font-size:13px;}
.slg-ops-table th {background:#f7f9fd;color:#657c9d;font-size:10px;letter-spacing:.6px;font-weight:850;text-align:left;padding:14px 17px;white-space:nowrap;}
.slg-ops-table td {padding:17px;border-top:1px solid #edf1f6;vertical-align:top;color:#213b59;line-height:1.55;}
.slg-ops-table tr:hover td {background:#fbfdff;}
.slg-ops-table td strong {font-weight:800;color:#102945;}
.slg-ops-table td small {display:block;color:#8295aa;margin-top:3px;}
.slg-ops-pill {font-size:11px;font-weight:750;display:inline-flex;align-items:center;border-radius:99px;padding:7px 10px;background:#edf3ff;color:#2e5eab;white-space:nowrap;}
.slg-ops-pill.green {background:#e2f8eb;color:#0b7650;}
.slg-ops-pill.orange {background:#fff0d9;color:#9c6212;}
.slg-ops-pill.red {background:#ffebed;color:#a83743;}
.slg-ops-footer {padding:15px 26px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;color:#7085a1;font-size:12px;border-top:1px solid #edf1f6;}
.slg-ops-empty {padding:45px 22px;text-align:center;color:#768ca8;line-height:1.6;font-size:13px;}
.slg-ops-empty svg{display:block;margin:auto auto 12px;color:#a1b2c7;}
.slg-ops-alert{background:#fff4f1;border:1px solid #fac9c3;color:#a23b34;padding:13px 16px;border-radius:10px;font-size:13px;margin:16px 26px;}
.slg-ops-notes {display:flex;flex-direction:column;gap:10px;padding:18px 25px;}
.slg-ops-note {border:1px solid #e1e8f2;border-radius:13px;padding:17px;display:flex;align-items:flex-start;gap:13px;}
.slg-ops-note > svg{color:#245da6;flex-shrink:0;margin-top:2px;}
.slg-ops-note-main {flex:1;min-width:0;}
.slg-ops-note-main strong{display:block;font-size:14px;color:#1a3555;margin-bottom:5px;}
.slg-ops-note-main p{margin:0;font-size:12px;color:#7387a1;line-height:1.6;}
.slg-ops-config {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;padding:23px 25px;}
.slg-ops-config article {border:1px solid #e0e7f2;background:#fff;border-radius:14px;padding:20px;}
.slg-ops-config h3{font-size:15px;margin:0 0 14px;color:#162e4c;}
.slg-ops-config dl{display:grid;grid-template-columns:1fr auto;gap:12px;margin:0;font-size:12px;}
.slg-ops-config dt{color:#7588a1;}.slg-ops-config dd{margin:0;color:#102945;font-weight:800;text-align:right;}
.slg-ops-footnote {padding:15px 22px;margin:0 25px 22px;background:#f5f8fd;border:1px solid #e0eaf6;border-radius:12px;color:#71849c;font-size:12px;line-height:1.6;}
@media(max-width:850px){.slg-ops-metrics{grid-template-columns:1fr 1fr;}.slg-ops-config{grid-template-columns:1fr;}}
@media(max-width:570px){.slg-ops-hero{padding:24px 20px;}.slg-ops-hero-mark{display:none;}.slg-ops-metrics{grid-template-columns:1fr;}.slg-ops-board-head,.slg-ops-toolbar,.slg-ops-footer{padding-left:17px;padding-right:17px;}.slg-ops-notes,.slg-ops-config{padding:17px;}.slg-ops-footnote{margin:0 17px 17px;}}
`;

const estadoVisibleDocumento = (doc) => {
  if (!doc.tiene_archivo) return { etiqueta: 'Sin evidencia', clase: 'is-warn', filtro: 'sin_archivo' };
  if (doc.estado === 'Validado') return { etiqueta: 'Validado', clase: 'is-good', filtro: 'Validado' };
  if (doc.estado === 'Observado') return { etiqueta: 'Observado', clase: 'is-bad', filtro: 'Observado' };
  return { etiqueta: 'Pendiente', clase: 'is-neutral', filtro: 'Pendiente' };
};

// Evita que los husos horarios alteren un día guardado como DATE en PostgreSQL.
const mostrarFechaPeriodo = (valor) => {
  if (!valor) return 'No definida';
  const texto = String(valor).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return 'No definida';
  const [anio, mes, dia] = texto.split('-');
  return `${dia}/${mes}/${anio}`;
};

const botonTabla = (fondo, color) => ({
  display: 'inline-flex', alignItems: 'center', gap: 5,
  padding: '7px 9px', border: 'none', borderRadius: 7,
  background: fondo, color, fontSize: 11, fontWeight: 800,
  cursor: 'pointer'
});


// ================================
// PADRÓN ACADÉMICO DE ESTUDIANTES
// La matrícula se determina desde solicitudes_matricula,
// nunca desde el campo heredado alumnos.estado.
// ================================
function PanelEstudiantes({ estudiantes, solicitudes, grados, periodos, busquedaGlobal, onActualizar, cargando, error }) {
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('todos');
  const [periodoSeleccionado, setPeriodoSeleccionado] = useState('activo');
  const [pagina, setPagina] = useState(1);
  const [ficha, setFicha] = useState(null);
  const limite = 10;
  const periodoActivo = periodos.find(p => p.estado === 'Activo');
  const periodoId = periodoSeleccionado === 'activo'
    ? (periodoActivo ? Number(periodoActivo.id_periodo) : null)
    : periodoSeleccionado === 'todos' ? null : Number(periodoSeleccionado);
  const tituloPeriodo = periodoSeleccionado === 'activo'
    ? (periodoActivo?.nombre_periodo || 'Periodo activo no definido')
    : periodoSeleccionado === 'todos' ? 'Todos los periodos'
      : (periodos.find(p => Number(p.id_periodo) === periodoId)?.nombre_periodo || 'Periodo seleccionado');
  const fecha = valor => {
    if (!valor) return 'No registrada';
    const texto = String(valor).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return 'No registrada';
    return `${texto.slice(8, 10)}/${texto.slice(5, 7)}/${texto.slice(0, 4)}`;
  };
  const estadoInfo = estado => {
    const diccionario = {
      aprobada: ['Aprobada', 'is-approved'],
      pendiente: ['Pendiente', 'is-pending'],
      en_revision: ['En revisión', 'is-progress'],
      observada: ['Observada', 'is-observed'],
      rechazada: ['Rechazada', 'is-rejected']
    };
    return diccionario[estado] || ['Sin solicitud', 'is-unlinked'];
  };
  const solicitudesPorEstudiante = new Map();
  [...solicitudes]
    .filter(sol => periodoId == null || Number(sol.id_periodo) === periodoId)
    .sort((a, b) => Number(b.id_solicitud || 0) - Number(a.id_solicitud || 0))
    .forEach(sol => {
      const identificador = sol.id_alumno != null
        ? `id:${sol.id_alumno}`
        : (sol.numero_documento ? `dni:${sol.numero_documento}` : null);
      if (identificador && !solicitudesPorEstudiante.has(identificador)) {
        solicitudesPorEstudiante.set(identificador, sol);
      }
    });
  const registros = (Array.isArray(estudiantes) ? estudiantes : []).map(est => {
    const solicitud = solicitudesPorEstudiante.get(`id:${est.id_alumno}`) ||
      (est.numero_documento ? solicitudesPorEstudiante.get(`dni:${est.numero_documento}`) : null);
    const aulaId = solicitud?.id_aula;
    const aula = aulaId != null ? grados.find(g => Number(g.id_aula) === Number(aulaId)) : null;
    const aprobado = solicitud?.estado === 'aprobada';
    const nombres = [est.apellido_paterno, est.apellido_materno, est.primer_nombre, est.segundo_nombre].filter(Boolean).join(' ');
    return {
      ...est,
      nombreCompleto: nombres || `Registro #${est.id_alumno}`,
      solicitud,
      estadoMatricula: solicitud?.estado || 'sin_solicitud',
      gradoVisible: solicitud?.grado_solicitado || solicitud?.grado || (aprobado ? aula?.grado : null) || est.grado || 'No definido',
      seccionVisible: aprobado ? (solicitud?.seccion || aula?.seccion || 'No asignada') : 'No asignada',
      turnoVisible: aprobado ? (solicitud?.turno || aula?.turno || 'Sin definir') : 'Sin asignar'
    };
  });
  const normalizar = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es-PE');
  const termino = normalizar(busqueda.trim());
  const global = normalizar(busquedaGlobal.trim());
  const visibles = registros.filter(est => {
    const coincideFiltro = filtro === 'todos' ||
      (filtro === 'proceso' ? ['pendiente', 'en_revision', 'observada'].includes(est.estadoMatricula) : est.estadoMatricula === filtro);
    const campos = normalizar([est.id_alumno, est.nombreCompleto, est.numero_documento, est.gradoVisible, est.estadoMatricula].join(' '));
    return coincideFiltro && campos.includes(termino) && campos.includes(global);
  }).sort((a, b) => a.nombreCompleto.localeCompare(b.nombreCompleto, 'es'));
  const paginas = Math.max(1, Math.ceil(visibles.length / limite));
  const paginaActual = Math.min(pagina, paginas);
  const mostrados = visibles.slice((paginaActual - 1) * limite, paginaActual * limite);
  const aprobadas = registros.filter(r => r.estadoMatricula === 'aprobada').length;
  const enProceso = registros.filter(r => ['pendiente', 'en_revision', 'observada'].includes(r.estadoMatricula)).length;
  const sinSolicitud = registros.filter(r => r.estadoMatricula === 'sin_solicitud').length;
  const elegirFiltro = (setter, valor) => { setter(valor); setPagina(1); };

  return (
    <section className="slg-students" aria-label="Directorio de estudiantes">
      <header className="slg-students-hero">
        <div><span className="slg-students-kicker"><GraduationCap size={16} /> REGISTRO ACADÉMICO</span>
          <h1>Estudiantes</h1>
          <p>Directorio de alumnos registrados, solicitudes y asignaciones académicas. Información consultada desde Supabase.</p>
        </div>
        <div className="slg-students-hero-icon"><Users size={29} /></div>
      </header>
      <div className="slg-students-stats">
        <div className="slg-students-stat"><span className="is-blue"><Users size={21} /></span><div><small>Alumnos registrados</small><strong>{registros.length}</strong></div></div>
        <div className="slg-students-stat"><span className="is-green"><CheckCircle2 size={21} /></span><div><small>Solicitudes aprobadas</small><strong>{aprobadas}</strong></div></div>
        <div className="slg-students-stat"><span className="is-orange"><Clock size={21} /></span><div><small>En trámite</small><strong>{enProceso}</strong></div></div>
        <div className="slg-students-stat"><span className="is-gray"><AlertCircle size={21} /></span><div><small>Sin solicitud asociada</small><strong>{sinSolicitud}</strong></div></div>
      </div>
      <div className="slg-students-board">
        <div className="slg-students-board-heading"><div><span className="slg-students-eyebrow">DIRECTORIO INSTITUCIONAL</span><h2>Padrón de estudiantes</h2><p>El estado de matrícula corresponde a las solicitudes del periodo seleccionado.</p></div>
          <button type="button" className="slg-students-refresh" onClick={onActualizar} disabled={cargando}><RefreshCw size={16} />{cargando ? 'Actualizando…' : 'Actualizar'}</button>
        </div>
        <div className="slg-students-toolbar">
          <label className="slg-students-search"><Search size={17} /><input type="search" value={busqueda} onChange={e => elegirFiltro(setBusqueda, e.target.value)} placeholder="Buscar por nombre, DNI o grado…" aria-label="Buscar estudiantes" /></label>
          <select value={periodoSeleccionado} aria-label="Filtrar por periodo escolar" onChange={e => elegirFiltro(setPeriodoSeleccionado, e.target.value)}>
            <option value="activo">Periodo activo</option>
            <option value="todos">Todos los periodos</option>
            {periodos.map(p => <option value={String(p.id_periodo)} key={p.id_periodo}>{p.nombre_periodo}</option>)}
          </select>
          <select value={filtro} aria-label="Filtrar por estado" onChange={e => elegirFiltro(setFiltro, e.target.value)}>
            <option value="todos">Todos los estados</option><option value="aprobada">Aprobadas</option>
            <option value="proceso">En trámite</option><option value="rechazada">Rechazadas</option>
            <option value="sin_solicitud">Sin solicitud</option>
          </select>
        </div>
        {error && <p role="alert" className="slg-students-error">No fue posible cargar el padrón: {error}</p>}
        <div className="slg-students-subhead"><span>{visibles.length} de {registros.length} estudiantes</span><span>{tituloPeriodo}</span></div>
        <div className="slg-students-table-scroll"><table className="slg-students-table">
          <thead><tr><th>ESTUDIANTE</th><th>DNI</th><th>GRADO</th><th>SECCIÓN / TURNO</th><th>MATRÍCULA</th><th>ACCIONES</th></tr></thead>
          <tbody>{mostrados.length ? mostrados.map(est => {
            const [estado, clase] = estadoInfo(est.estadoMatricula);
            return <tr key={est.id_alumno}>
              <td><div className="slg-students-person"><span className="slg-students-avatar"><UserRound size={18} /></span><div><strong>{est.nombreCompleto}</strong><small>Registro #{String(est.id_alumno).padStart(4, '0')}</small></div></div></td>
              <td>{est.numero_documento || 'No registrado'}</td>
              <td>{est.gradoVisible}</td>
              <td>{est.estadoMatricula === 'aprobada' ? `${est.seccionVisible} · ${est.turnoVisible}` : 'No asignada'}</td>
              <td><span className={`slg-students-status ${clase}`}>{estado}</span></td>
              <td><button className="slg-students-detail-btn" type="button" onClick={() => setFicha(est)}>Ver ficha <ChevronRight size={15} /></button></td>
            </tr>;
          }) : <tr><td colSpan="6" className="slg-students-empty">{cargando ? 'Cargando estudiantes…' : error ? 'No se pudo cargar la información.' : 'No se encontraron estudiantes con estos filtros.'}</td></tr>}</tbody>
        </table></div>
        <footer className="slg-students-footer"><span>Mostrando {visibles.length ? (paginaActual - 1) * limite + 1 : 0}–{Math.min(paginaActual * limite, visibles.length)} de {visibles.length}</span>
          <div><button type="button" disabled={paginaActual === 1} onClick={() => setPagina(x => Math.max(1, x - 1))}>Anterior</button><span>Página {paginaActual} de {paginas}</span><button type="button" disabled={paginaActual >= paginas} onClick={() => setPagina(x => Math.min(paginas, x + 1))}>Siguiente</button></div>
        </footer>
      </div>
      <div className="slg-students-note"><Info size={16} /><span>Un alumno registrado no equivale automáticamente a una matrícula aprobada. La verificación se basa en solicitudes del periodo seleccionado.</span></div>
      {ficha && <div className="slg-students-modal-layer" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setFicha(null); }}>
        <div className="slg-students-modal" role="dialog" aria-modal="true" aria-labelledby="slg-ficha-estudiante-title">
          <header><div><span className="slg-students-eyebrow">EXPEDIENTE DEL ESTUDIANTE</span><h2 id="slg-ficha-estudiante-title">{ficha.nombreCompleto}</h2><small>Registro #{String(ficha.id_alumno).padStart(4, '0')}</small></div><button type="button" onClick={() => setFicha(null)} aria-label="Cerrar ficha"><X size={21} /></button></header>
          <div className="slg-students-modal-content">
            <h3>Datos personales</h3><dl><div><dt>DNI</dt><dd>{ficha.numero_documento || 'No registrado'}</dd></div><div><dt>Fecha de nacimiento</dt><dd>{fecha(ficha.fecha_nacimiento)}</dd></div></dl>
            <h3>Situación académica · {tituloPeriodo}</h3><dl><div><dt>Estado de solicitud</dt><dd>{estadoInfo(ficha.estadoMatricula)[0]}</dd></div><div><dt>Grado</dt><dd>{ficha.gradoVisible}</dd></div><div><dt>Sección</dt><dd>{ficha.seccionVisible}</dd></div><div><dt>Turno</dt><dd>{ficha.turnoVisible}</dd></div><div><dt>Solicitud vinculada</dt><dd>{ficha.solicitud?.id_solicitud ? `#${ficha.solicitud.id_solicitud}` : 'No registrada'}</dd></div></dl>
            <p className="slg-students-modal-hint">Este panel es de consulta. Los cambios de estado y las asignaciones se realizan desde Matrículas para conservar el historial.</p>
          </div>
          <footer><button type="button" onClick={() => setFicha(null)}>Cerrar ficha</button></footer>
        </div>
      </div>}
    </section>
  );
}


// Directorio de apoderados: la fuente de parentescos es alumno_apoderado,
// nunca los campos de contacto copiados en alumnos.
function PanelApoderados({ apoderados, onActualizar, cargando, error, busquedaGlobal }) {
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('todos');
  const [pagina, setPagina] = useState(1);
  const [ficha, setFicha] = useState(null);
  const limite = 10;

  const normalizar = valor => String(valor ?? '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es-PE');
  const registros = Array.isArray(apoderados) ? apoderados : [];
  const conCuenta = registros.filter(a => a.tiene_cuenta).length;
  const conEstudiantes = registros.filter(a => Array.isArray(a.estudiantes) && a.estudiantes.length > 0).length;
  const sinEstudiantes = registros.length - conEstudiantes;
  const visibles = registros.filter(a => {
    const estudiantes = Array.isArray(a.estudiantes) ? a.estudiantes : [];
    const cumpleEstado = filtro === 'todos'
      || (filtro === 'cuenta' && Boolean(a.tiene_cuenta))
      || (filtro === 'vinculado' && estudiantes.length > 0)
      || (filtro === 'sin_vinculo' && estudiantes.length === 0);
    const texto = normalizar([
      a.id_apoderado, a.nombres, a.apellidos, a.numero_documento,
      a.telefono, a.correo, ...estudiantes.map(e => e.nombre_estudiante)
    ].join(' '));
    return cumpleEstado && texto.includes(normalizar(busqueda.trim()))
      && texto.includes(normalizar(busquedaGlobal.trim()));
  }).sort((a, b) =>
    `${a.apellidos || ''} ${a.nombres || ''}`.localeCompare(
      `${b.apellidos || ''} ${b.nombres || ''}`, 'es'
    )
  );
  const paginas = Math.max(1, Math.ceil(visibles.length / limite));
  const paginaActual = Math.min(pagina, paginas);
  const mostrados = visibles.slice((paginaActual - 1) * limite, paginaActual * limite);
  const cambiar = (setter, valor) => { setter(valor); setPagina(1); };

  return (
    <section className="slg-students slg-guardians" aria-label="Directorio de apoderados">
      <header className="slg-students-hero">
        <div>
          <span className="slg-students-kicker"><ShieldCheck size={16} /> GESTIÓN FAMILIAR</span>
          <h1>Apoderados</h1>
          <p>Directorio institucional de responsables y sus estudiantes vinculados. La relación registrada no acredita por sí sola la identidad ni la tutela.</p>
        </div>
        <div className="slg-students-hero-icon"><UserPlus size={29} /></div>
      </header>
      <div className="slg-students-stats">
        <div className="slg-students-stat"><span className="is-blue"><Users size={21} /></span><div><small>Apoderados registrados</small><strong>{registros.length}</strong></div></div>
        <div className="slg-students-stat"><span className="is-green"><ShieldCheck size={21} /></span><div><small>Con cuenta vinculada</small><strong>{conCuenta}</strong></div></div>
        <div className="slg-students-stat"><span className="is-orange"><Link2 size={21} /></span><div><small>Con estudiante asociado</small><strong>{conEstudiantes}</strong></div></div>
        <div className="slg-students-stat"><span className="is-gray"><AlertCircle size={21} /></span><div><small>Sin estudiante asociado</small><strong>{sinEstudiantes}</strong></div></div>
      </div>
      <div className="slg-students-board">
        <div className="slg-students-board-heading">
          <div><span className="slg-students-eyebrow">DIRECTORIO INSTITUCIONAL</span>
            <h2>Padrón de apoderados</h2>
            <p>Una fila por apoderado. Consulta los vínculos registrados y las cuentas de acceso.</p>
          </div>
          <button type="button" className="slg-students-refresh" disabled={cargando} onClick={onActualizar}>
            <RefreshCw size={16} />{cargando ? 'Actualizando…' : 'Actualizar'}
          </button>
        </div>
        <div className="slg-students-toolbar">
          <label className="slg-students-search"><Search size={17} />
            <input type="search" value={busqueda} onChange={e => cambiar(setBusqueda, e.target.value)}
              placeholder="Buscar por apoderado, DNI, correo o estudiante…" aria-label="Buscar apoderados" />
          </label>
          <select value={filtro} onChange={e => cambiar(setFiltro, e.target.value)} aria-label="Filtrar apoderados">
            <option value="todos">Todos los apoderados</option>
            <option value="cuenta">Con cuenta de acceso</option>
            <option value="vinculado">Con estudiante asociado</option>
            <option value="sin_vinculo">Sin estudiante asociado</option>
          </select>
        </div>
        {error && <p className="slg-students-error" role="alert">Error consultando apoderados: {error}</p>}
        <div className="slg-students-subhead"><span>{visibles.length} de {registros.length} apoderados</span><span>Datos de Supabase</span></div>
        <div className="slg-students-table-scroll"><table className="slg-students-table">
          <thead><tr><th>APODERADO</th><th>DOCUMENTO</th><th>CONTACTO</th><th>ESTUDIANTES ASOCIADOS</th><th>CUENTA</th><th>ACCIONES</th></tr></thead>
          <tbody>
            {mostrados.length ? mostrados.map(a => {
              const asociados = Array.isArray(a.estudiantes) ? a.estudiantes : [];
              return <tr key={a.id_apoderado}>
                <td><div className="slg-students-person"><span className="slg-students-avatar"><UserRound size={18} /></span>
                  <div><strong>{[a.apellidos, a.nombres].filter(Boolean).join(' ') || 'Sin nombre'}</strong><small>Registro #{String(a.id_apoderado).padStart(4, '0')}</small></div>
                </div></td>
                <td>{a.numero_documento || 'No registrado'}</td>
                <td><div className="slg-guardians-contact"><span>{a.telefono || 'Sin teléfono'}</span><small>{a.correo || 'Sin correo'}</small></div></td>
                <td><span className="slg-guardians-count">{asociados.length} {asociados.length === 1 ? 'estudiante' : 'estudiantes'}</span></td>
                <td><span className={`slg-students-status ${a.tiene_cuenta ? 'is-approved' : 'is-unlinked'}`}>{a.tiene_cuenta ? 'Vinculada' : 'Sin cuenta'}</span></td>
                <td><button type="button" className="slg-students-detail-btn" onClick={() => setFicha(a)}>Ver ficha <ChevronRight size={15} /></button></td>
              </tr>;
            }) : <tr><td className="slg-students-empty" colSpan="6">{cargando ? 'Cargando apoderados…' : error ? 'No fue posible consultar el directorio.' : 'No se encontraron apoderados.'}</td></tr>}
          </tbody>
        </table></div>
        <footer className="slg-students-footer"><span>Mostrando {visibles.length ? (paginaActual - 1) * limite + 1 : 0}–{Math.min(paginaActual * limite, visibles.length)} de {visibles.length}</span>
          <div><button type="button" disabled={paginaActual === 1} onClick={() => setPagina(p => Math.max(1, p - 1))}>Anterior</button>
            <span>Página {paginaActual} de {paginas}</span>
            <button type="button" disabled={paginaActual >= paginas} onClick={() => setPagina(p => Math.min(paginas, p + 1))}>Siguiente</button>
          </div>
        </footer>
      </div>
      <div className="slg-students-note"><Info size={16} /><span>Los vínculos proceden de la tabla alumno_apoderado. La verificación documental se realiza exclusivamente desde Matrículas y Documentos.</span></div>
      {ficha && <div className="slg-students-modal-layer" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setFicha(null); }}>
        <div className="slg-students-modal" role="dialog" aria-modal="true" aria-labelledby="slg-ficha-apoderado-title">
          <header><div><span className="slg-students-eyebrow">EXPEDIENTE FAMILIAR</span><h2 id="slg-ficha-apoderado-title">{[ficha.apellidos, ficha.nombres].filter(Boolean).join(' ')}</h2>
            <small>Apoderado #{String(ficha.id_apoderado).padStart(4, '0')}</small></div>
            <button type="button" onClick={() => setFicha(null)} aria-label="Cerrar ficha"><X size={21} /></button>
          </header>
          <div className="slg-students-modal-content">
            <h3>Datos de contacto</h3>
            <dl><div><dt>Documento</dt><dd>{[ficha.tipo_documento, ficha.numero_documento].filter(Boolean).join(' · ') || 'No registrado'}</dd></div>
              <div><dt>Teléfono</dt><dd>{ficha.telefono || 'No registrado'}</dd></div><div><dt>Correo</dt><dd>{ficha.correo || 'No registrado'}</dd></div>
              <div><dt>Dirección</dt><dd>{ficha.direccion || 'No registrada'}</dd></div><div><dt>Cuenta de acceso</dt><dd>{ficha.tiene_cuenta ? 'Vinculada' : 'No asociada'}</dd></div></dl>
            <h3>Estudiantes asociados ({Array.isArray(ficha.estudiantes) ? ficha.estudiantes.length : 0})</h3>
            {Array.isArray(ficha.estudiantes) && ficha.estudiantes.length ?
              <div className="slg-guardians-linked">{ficha.estudiantes.map(e => <div key={e.id_alumno}>
                <strong>{e.nombre_estudiante || `Estudiante #${e.id_alumno}`}</strong>
                <span>DNI: {e.numero_documento || 'No registrado'} · {e.parentesco || 'Parentesco no registrado'}</span>
              </div>)}</div> : <p>Sin estudiantes asociados en la tabla de vínculos.</p>}
            <p className="slg-students-modal-hint">Esta ficha es de consulta. La existencia de una relación registrada no sustituye la revisión documental ni acredita por sí sola el parentesco.</p>
          </div>
          <footer><button type="button" onClick={() => setFicha(null)}>Cerrar ficha</button></footer>
        </div>
      </div>}
    </section>
  );
}

// ================================================================
// GESTIÓN DE USUARIOS — ADMINISTRACIÓN
// Usa las rutas existentes de /api/usuarios.
// El archivo se conserva íntegro: otros módulos no se modifican.
// ================================================================
const ESTILOS_GESTION_USUARIOS = `
.gua-root{display:flex;flex-direction:column;gap:19px;color:#142b4b;font-family:inherit;min-width:0}
.gua-root *{box-sizing:border-box}
.gua-root button,.gua-root input,.gua-root select,.gua-root textarea{font:inherit}
.gua-root button:focus-visible,.gua-root input:focus-visible,.gua-root select:focus-visible,.gua-root textarea:focus-visible{outline:3px solid #94bafa;outline-offset:2px}
.gua-hero{position:relative;overflow:hidden;background:linear-gradient(115deg,#0d203c,#1a406c);border-radius:19px;color:white;padding:29px 32px;display:flex;align-items:center;justify-content:space-between;gap:20px;border:1px solid #264c77}
.gua-hero::after{content:'';position:absolute;border:1px solid #ffffff15;width:300px;height:300px;border-radius:50%;right:-100px;top:-180px;box-shadow:0 0 0 40px #ffffff05,0 0 0 83px #ffffff04;pointer-events:none}
.gua-kicker{font-size:10px;font-weight:850;letter-spacing:1.6px;color:#e6b877}
.gua-hero h2{color:white;margin:9px 0;font-size:clamp(23px,3vw,31px);font-weight:850;letter-spacing:-.6px}
.gua-hero p{margin:0;color:#cbd9ed;font-size:13px;line-height:1.65}
.gua-hero-icon{display:grid;place-items:center;width:65px;height:65px;border:1px solid #ffffff39;border-radius:16px;background:#ffffff12;color:#edbe75;flex-shrink:0;position:relative;z-index:1}
.gua-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
.gua-stat{display:flex;align-items:center;gap:13px;background:#fff;border:1px solid #dfe7f2;border-radius:15px;padding:18px;min-width:0}
.gua-stat-icon{width:44px;height:44px;border-radius:12px;background:#eaf1ff;color:#235ec0;display:grid;place-items:center;flex-shrink:0}
.gua-stat-icon.good{background:#e6f7ef;color:#0f9068}.gua-stat-icon.warn{background:#fff3dc;color:#b37515}.gua-stat-icon.gray{background:#edf1f6;color:#667991}
.gua-stat small{display:block;color:#7084a1;font-size:12px;font-weight:650}.gua-stat strong{display:block;color:#102846;font-size:26px;line-height:1.3;margin-top:4px}
.gua-panel{background:#fff;border:1px solid #dfe7f2;border-radius:18px;overflow:hidden;box-shadow:0 9px 26px #14345709}
.gua-panel-head{padding:23px 25px;display:flex;gap:15px;align-items:center;justify-content:space-between;flex-wrap:wrap;border-bottom:1px solid #ecf0f6}
.gua-panel-head h3{color:#132f4d;margin:6px 0 4px;font-size:21px;letter-spacing:-.45px}.gua-panel-head p{color:#778ba6;font-size:12px;line-height:1.5;margin:0}
.gua-actions{display:flex;gap:9px;align-items:center;flex-wrap:wrap}
.gua-btn{border:1px solid #cddbed;border-radius:9px;background:#fff;color:#1a487e;padding:9px 13px;display:inline-flex;align-items:center;gap:7px;justify-content:center;cursor:pointer;font-size:12px!important;font-weight:800;min-height:37px;white-space:nowrap}
.gua-btn:hover:not(:disabled){background:#f1f7ff}.gua-btn:disabled{opacity:.55;cursor:not-allowed}
.gua-btn.primary{background:#122c4f;color:white;border-color:#122c4f}.gua-btn.primary:hover:not(:disabled){background:#214d7f}
.gua-btn.danger{background:#fff1f1;color:#ae2d36;border-color:#ffd3d6}.gua-btn.danger:hover:not(:disabled){background:#ffe8e8}
.gua-btn.good{background:#e8f8f0;color:#087553;border-color:#c6ead8}.gua-btn.good:hover:not(:disabled){background:#d9f5e7}
.gua-toolbar{padding:17px 25px;display:flex;gap:10px;flex-wrap:wrap;border-bottom:1px solid #ecf0f6;background:#fcfdff}
.gua-search{display:flex;align-items:center;gap:9px;border:1px solid #d5e1f1;background:white;border-radius:10px;padding:0 12px;flex:1 1 220px;color:#8195af;min-width:170px}
.gua-search input{padding:11px 0;min-width:0;width:100%;border:0;outline:0;font-size:13px;color:#173451;background:transparent}
.gua-toolbar select{min-width:155px;border:1px solid #d5e1f1;border-radius:10px;color:#173451;background:white;padding:0 11px;font-size:12px;font-weight:750;height:43px}
.gua-notice{margin:13px 25px 0;display:flex;gap:9px;align-items:center;background:#eaf9f1;color:#087553;border:1px solid #b6e8d1;padding:12px 15px;border-radius:10px;font-size:12px}
.gua-notice.error{background:#fff2f2;color:#a12f35;border-color:#f5bfc3}
.gua-tablewrap{overflow-x:auto}.gua-table{width:100%;min-width:850px;border-collapse:collapse;text-align:left}
.gua-table th{background:#f6f8fc;color:#637c9d;font-size:10px;font-weight:850;letter-spacing:.5px;padding:14px 15px}
.gua-table td{padding:16px 15px;border-top:1px solid #edf1f7;font-size:12px;vertical-align:middle;line-height:1.5}
.gua-table tr:hover td{background:#fbfdff}
.gua-person{display:flex;gap:10px;align-items:center}.gua-avatar{width:39px;height:39px;border-radius:11px;display:grid;place-items:center;color:#2c5cbd;background:#eaf1ff;font-weight:850;flex-shrink:0}
.gua-person strong{font-weight:850;color:#142c4d;display:block;font-size:13px}.gua-person small{display:block;margin-top:3px;color:#8296ad}
.gua-email{overflow-wrap:anywhere}.gua-tag{display:inline-block;border-radius:99px;padding:6px 10px;font-size:11px;font-weight:800;background:#eff2f8;color:#536985;white-space:nowrap}.gua-tag.admin{background:#f2eafe;color:#7c3bd3}.gua-tag.guardian{background:#eaf3ff;color:#2457a7}
.gua-status{display:inline-flex;gap:7px;align-items:center;font-weight:800;white-space:nowrap}.gua-status::before{content:'';width:8px;height:8px;border-radius:50%;background:currentColor}
.gua-status.activo{color:#0b8661}.gua-status.inactivo{color:#ba781a}.gua-status.archivado{color:#64748b}
.gua-protected{color:#64748b;display:inline-flex;gap:6px;align-items:center;font-weight:700;font-size:11px}
.gua-empty{text-align:center;padding:38px!important;color:#7a8da5}.gua-footer{padding:15px 24px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center;color:#7a8ca6;font-size:12px;border-top:1px solid #ecf0f6}
.gua-footnote{background:#f6f9fe;border:1px solid #dce6f3;border-radius:12px;padding:14px 17px;display:flex;align-items:flex-start;gap:9px;color:#637891;font-size:12px;line-height:1.55}
.gua-overlay{position:fixed;inset:0;z-index:220;display:flex;align-items:center;justify-content:center;padding:17px;background:#081729b9;backdrop-filter:blur(4px)}
.gua-dialog{width:min(100%,490px);border-radius:18px;overflow:hidden;background:white;box-shadow:0 30px 85px #081a3533;max-height:90vh;display:flex;flex-direction:column}
.gua-dialog-head{padding:22px 25px;display:flex;justify-content:space-between;align-items:start;gap:13px;border-bottom:1px solid #eaf0f7}
.gua-dialog h3{font-size:23px;color:#102b4d;margin:9px 0 0}.gua-dialog-content{padding:20px 25px;overflow-y:auto}.gua-dialog-content p{margin:0 0 15px;color:#627792;font-size:13px;line-height:1.7}
.gua-dialog-content textarea{width:100%;min-height:105px;resize:vertical;border:1px solid #d0ddec;border-radius:10px;padding:11px;font-size:13px;color:#1b3553}
.gua-dialog-label{font-size:12px;font-weight:850;display:block;margin:0 0 8px}.gua-dialog-note{margin-top:13px;display:flex;gap:9px;background:#fff7e9;color:#86601c;border:1px solid #f2d9b2;padding:12px;border-radius:10px;line-height:1.5;font-size:12px}
.gua-dialog-foot{padding:18px 25px;border-top:1px solid #eaf0f7;display:flex;justify-content:flex-end;flex-wrap:wrap;gap:9px}
@media(max-width:1050px){.gua-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){.gua-stats{grid-template-columns:1fr}.gua-hero{padding:23px}.gua-hero-icon{display:none}.gua-panel-head,.gua-toolbar{padding:17px}.gua-footer{padding:15px}.gua-dialog-content,.gua-dialog-head,.gua-dialog-foot{padding-left:18px;padding-right:18px}}
`;

function GestionUsuariosAdmin({ onNuevoUsuario, refreshKey, busquedaGlobal = '' }) {
  const [registros, setRegistros] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('no_archivados');
  const [rolFiltro, setRolFiltro] = useState('todos');
  const [pagina, setPagina] = useState(1);
  const [accion, setAccion] = useState(null);
  const [motivo, setMotivo] = useState('');
  const [errorAccion, setErrorAccion] = useState('');
  const tamanoPagina = 10;

  const cargar = async () => {
    setCargando(true);
    setError('');
    try {
      const respuesta = await authFetch('http://localhost:3000/api/usuarios?archivo=todos', { cache: 'no-store' });
      const resultado = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) throw new Error(resultado.error || `No se pudo consultar usuarios (HTTP ${respuesta.status}).`);
      if (!Array.isArray(resultado)) throw new Error('El servidor no devolvió una lista de usuarios.');
      setRegistros(resultado);
    } catch (err) {
      setError(err.message || 'Error consultando los usuarios.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, [refreshKey]);

  const total = registros.length;
  const activos = registros.filter(u => !u.archivado_en && u.estado === 'Activo').length;
  const inactivos = registros.filter(u => !u.archivado_en && u.estado === 'Inactivo').length;
  const archivados = registros.filter(u => Boolean(u.archivado_en)).length;
  const normalizar = valor => String(valor ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es-PE');
  const textoLocal = normalizar(busqueda.trim());
  const textoGlobal = normalizar(busquedaGlobal.trim());
  const filtrados = registros.filter(u => {
    const condicionEstado = estadoFiltro === 'no_archivados'
      ? !u.archivado_en
      : estadoFiltro === 'archivados'
        ? Boolean(u.archivado_en)
        : estadoFiltro === 'todos' || (!u.archivado_en && u.estado === estadoFiltro);
    const condicionRol = rolFiltro === 'todos' || u.rol === rolFiltro;
    const texto = normalizar([u.id_usuario, u.nombres, u.email, u.rol].join(' '));
    return condicionEstado && condicionRol && texto.includes(textoLocal) && texto.includes(textoGlobal);
  });
  const paginas = Math.max(1, Math.ceil(filtrados.length / tamanoPagina));
  const paginaActual = Math.min(pagina, paginas);
  const visibles = filtrados.slice((paginaActual - 1) * tamanoPagina, paginaActual * tamanoPagina);
  const cambiarFiltro = (setter, valor) => { setter(valor); setPagina(1); };

  const abrir = (tipo, usuario) => {
    setMotivo('');
    setErrorAccion('');
    setAccion({ tipo, usuario });
  };

  const confirmar = async () => {
    if (!accion || guardando) return;
    const { tipo, usuario } = accion;
    const motivoLimpio = motivo.trim();
    if (['suspender', 'archivar'].includes(tipo) && (motivoLimpio.length < 8 || motivoLimpio.length > 500)) {
      setErrorAccion('Ingresa un motivo de 8 a 500 caracteres.');
      return;
    }
    const base = `http://localhost:3000/api/usuarios/${usuario.id_usuario}`;
    const ruta = tipo === 'archivar' ? `${base}/archivar`
      : tipo === 'restaurar' ? `${base}/restaurar` : `${base}/estado`;
    const datos = tipo === 'archivar' ? { motivo: motivoLimpio }
      : tipo === 'restaurar' ? {}
        : { estado: tipo === 'suspender' ? 'Inactivo' : 'Activo', motivo: motivoLimpio || 'Reactivación autorizada desde Administración' };
    setGuardando(true);
    setErrorAccion('');
    setAviso('');
    try {
      const respuesta = await authFetch(ruta, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos)
      });
      const contenido = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) throw new Error(contenido.error || `No se completó la operación (HTTP ${respuesta.status}).`);
      setAccion(null);
      setPagina(1);
      await cargar();
      const mensajes = {
        suspender: 'Se suspendió el acceso. El usuario conserva su historial.',
        reactivar: 'La cuenta fue reactivada correctamente.',
        archivar: 'Cuenta archivada. Ya no aparecerá en los usuarios activos o inactivos.',
        restaurar: 'Cuenta restaurada e inactiva. Puedes reactivarla cuando corresponda.'
      };
      setAviso(mensajes[tipo]);
    } catch (err) {
      setErrorAccion(err.message || 'No se completó la operación.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <section className="gua-root" aria-label="Gestión de usuarios y accesos">
      <style>{ESTILOS_GESTION_USUARIOS}</style>
      <header className="gua-hero">
        <div><span className="gua-kicker">ADMINISTRACIÓN INSTITUCIONAL</span><h2>Usuarios y roles</h2>
          <p>Gestiona accesos autorizados, conserva el historial y controla el ciclo de vida de las cuentas.</p></div>
        <div className="gua-hero-icon"><ShieldCheck size={33} /></div>
      </header>

      <div className="gua-stats">
        {[
          { titulo: 'Usuarios registrados', valor: total, icono: Users, clase: '' },
          { titulo: 'Cuentas activas', valor: activos, icono: CheckCircle2, clase: 'good' },
          { titulo: 'Cuentas inactivas', valor: inactivos, icono: Clock, clase: 'warn' },
          { titulo: 'Cuentas archivadas', valor: archivados, icono: FolderOpen, clase: 'gray' }
        ].map(dato => <div key={dato.titulo} className="gua-stat">
          <span className={`gua-stat-icon ${dato.clase}`}><dato.icono size={22} /></span>
          <div><small>{dato.titulo}</small><strong>{dato.valor}</strong></div>
        </div>)}
      </div>

      <div className="gua-panel">
        <div className="gua-panel-head">
          <div><span className="gua-kicker" style={{ color: '#ae7933' }}>CONTROL DE ACCESOS</span>
            <h3>Directorio institucional</h3>
            <p>Consulta, suspende, archiva o restaura cuentas sin borrar registros históricos.</p></div>
          <div className="gua-actions">
            <button type="button" className="gua-btn" onClick={cargar} disabled={cargando}>
              <RefreshCw size={15} />{cargando ? 'Actualizando...' : 'Actualizar'}</button>
            <button type="button" className="gua-btn primary" onClick={onNuevoUsuario}>
              <UserPlus size={16} /> Nuevo usuario</button>
          </div>
        </div>

        <div className="gua-toolbar">
          <label className="gua-search"><Search size={17} />
            <input type="search" aria-label="Buscar usuarios" placeholder="Buscar por nombre, correo o rol..."
              value={busqueda} onChange={e => cambiarFiltro(setBusqueda, e.target.value)} />
          </label>
          <select value={estadoFiltro} aria-label="Filtrar por estado" onChange={e => cambiarFiltro(setEstadoFiltro, e.target.value)}>
            <option value="no_archivados">No archivados</option>
            <option value="Activo">Activos</option>
            <option value="Inactivo">Inactivos</option>
            <option value="archivados">Archivados</option>
            <option value="todos">Todos</option>
          </select>
          <select value={rolFiltro} aria-label="Filtrar por rol" onChange={e => cambiarFiltro(setRolFiltro, e.target.value)}>
            <option value="todos">Todos los roles</option>
            <option value="Administrador">Administrador</option>
            <option value="Secretaria">Secretaría</option>
            <option value="Apoderado">Apoderado</option>
          </select>
        </div>

        {error && <div role="alert" className="gua-notice error"><AlertCircle size={16} />{error}</div>}
        {aviso && !error && <div role="status" className="gua-notice"><CheckCircle2 size={16} />{aviso}</div>}

        <div className="gua-tablewrap"><table className="gua-table">
          <thead><tr><th>USUARIO</th><th>CORREO DE ACCESO</th><th>ROL</th><th>ESTADO</th><th>ACCIONES</th></tr></thead>
          <tbody>
            {cargando ? <tr><td colSpan="5" className="gua-empty">Cargando usuarios...</td></tr>
              : visibles.length ? visibles.map(usuario => {
                const esAdministrador = usuario.rol === 'Administrador';
                const archivado = Boolean(usuario.archivado_en);
                const activo = !archivado && usuario.estado === 'Activo';
                const estadoNombre = archivado ? 'Archivado' : activo ? 'Activo' : 'Inactivo';
                const claseEstado = archivado ? 'archivado' : activo ? 'activo' : 'inactivo';
                return <tr key={usuario.id_usuario}>
                  <td><div className="gua-person"><span className="gua-avatar">{String(usuario.nombres || 'U').trim().charAt(0).toUpperCase()}</span>
                    <div><strong>{usuario.nombres || 'Sin nombre'}</strong><small>Registro #{String(usuario.id_usuario).padStart(4, '0')}</small></div></div></td>
                  <td className="gua-email">{usuario.email}</td>
                  <td><span className={`gua-tag ${esAdministrador ? 'admin' : usuario.rol === 'Apoderado' ? 'guardian' : ''}`}>{usuario.rol === 'Secretaria' ? 'Secretaría' : usuario.rol}</span></td>
                  <td><span className={`gua-status ${claseEstado}`}>{estadoNombre}</span></td>
                  <td><div className="gua-actions">
                    {esAdministrador ? <span className="gua-protected"><LockKeyhole size={14} /> Cuenta protegida</span>
                      : archivado ? <button type="button" className="gua-btn good" onClick={() => abrir('restaurar', usuario)}>
                        <RefreshCw size={14} /> Restaurar</button>
                        : activo ? <button type="button" className="gua-btn danger" onClick={() => abrir('suspender', usuario)}>Suspender acceso</button>
                          : <><button type="button" className="gua-btn good" onClick={() => abrir('reactivar', usuario)}>Reactivar</button>
                            <button type="button" className="gua-btn" onClick={() => abrir('archivar', usuario)}><Folder size={14} /> Archivar</button></>}
                  </div></td>
                </tr>;
              }) : <tr><td colSpan="5" className="gua-empty">{error ? 'No se pudo cargar el directorio.' : 'No se encontraron usuarios con esos filtros.'}</td></tr>}
          </tbody>
        </table></div>
        <footer className="gua-footer">
          <span>Mostrando {filtrados.length ? (paginaActual - 1) * tamanoPagina + 1 : 0}–{Math.min(paginaActual * tamanoPagina, filtrados.length)} de {filtrados.length} usuarios</span>
          <div className="gua-actions">
            <button type="button" className="gua-btn" disabled={paginaActual === 1 || cargando} onClick={() => setPagina(p => Math.max(1, p - 1))}>Anterior</button>
            <span>Página {paginaActual} de {paginas}</span>
            <button type="button" className="gua-btn" disabled={paginaActual >= paginas || cargando} onClick={() => setPagina(p => Math.min(paginas, p + 1))}>Siguiente</button>
          </div>
        </footer>
      </div>

      <div className="gua-footnote"><ShieldCheck size={17} />
        <span>Las cuentas de Administrador están protegidas. Archivar una cuenta no elimina solicitudes de matrícula, documentos ni historiales vinculados. El servidor valida las operaciones antes de guardarlas.</span>
      </div>

      {accion && <div className="gua-overlay" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget && !guardando) setAccion(null) }}>
        <div className="gua-dialog" role="dialog" aria-modal="true" aria-labelledby="gua-dialog-title">
          <header className="gua-dialog-head"><div><span className="gua-kicker" style={{ color: '#a97a39' }}>CONFIRMACIÓN ADMINISTRATIVA</span>
            <h3 id="gua-dialog-title">{({ suspender: 'Suspender acceso', reactivar: 'Reactivar cuenta', archivar: 'Archivar usuario', restaurar: 'Restaurar cuenta' })[accion.tipo]}</h3></div>
            <button type="button" className="gua-btn" aria-label="Cerrar" disabled={guardando} onClick={() => setAccion(null)}><X size={17} /></button>
          </header>
          <div className="gua-dialog-content">
            <p>Estás por modificar el acceso de <strong>{accion.usuario.nombres}</strong> ({accion.usuario.email}).</p>
            {accion.tipo === 'archivar' && <p>La cuenta desaparecerá del directorio habitual, pero conservará su información y el historial de operaciones.</p>}
            {accion.tipo === 'restaurar' && <p>La cuenta se recuperará en estado inactivo. Para permitirle iniciar sesión, debes reactivarla después.</p>}
            {accion.tipo === 'suspender' && <p>Se bloqueará su acceso al sistema. No se eliminarán sus registros anteriores.</p>}
            {['suspender', 'archivar'].includes(accion.tipo) && <>
              <label className="gua-dialog-label" htmlFor="gua-motivo">Motivo obligatorio (8–500 caracteres)</label>
              <textarea id="gua-motivo" maxLength={500} value={motivo} onChange={e => setMotivo(e.target.value)}
                placeholder="Ej.: El personal ha finalizado su vínculo con la institución." />
            </>}
            <div className="gua-dialog-note"><Info size={17} /><span>El sistema registrará el responsable autenticado y la fecha de la operación.</span></div>
            {errorAccion && <div role="alert" className="gua-notice error" style={{ margin: '13px 0 0' }}><AlertCircle size={16} />{errorAccion}</div>}
          </div>
          <footer className="gua-dialog-foot">
            <button type="button" className="gua-btn" disabled={guardando} onClick={() => setAccion(null)}>Cancelar</button>
            <button type="button" className={`gua-btn ${['suspender', 'archivar'].includes(accion.tipo) ? 'danger' : 'primary'}`}
              disabled={guardando} onClick={confirmar}>{guardando ? 'Guardando...' : 'Confirmar operación'}</button>
          </footer>
        </div>
      </div>}
    </section>
  );
}

export default function DashboardAdmin({ setAutorizado, modoSecretaria = false }) {
  // ==========================================
  // NUEVO: LECTURA DEL USUARIO Y SU ROL
  // ==========================================

  const usuarioActual = JSON.parse(sessionStorage.getItem('userAuth') || '{}');
  const esAdmin = usuarioActual.rol === 'Administrador';

  const [apoderados, setApoderados] = useState([]);
  const [cargandoApoderados, setCargandoApoderados] = useState(false);
  const [errorApoderados, setErrorApoderados] = useState('');
  const [estudiantes, setEstudiantes] = useState([]);
  const [cargandoEstudiantes, setCargandoEstudiantes] = useState(false);
  const [errorEstudiantes, setErrorEstudiantes] = useState('');
  const [solicitudes, setSolicitudes] = useState([]);
  const [cargandoSolicitudes, setCargandoSolicitudes] = useState(false);
  const [errorSolicitudes, setErrorSolicitudes] = useState('');
  const [avisoTramite, setAvisoTramite] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [busquedaMatriculas, setBusquedaMatriculas] = useState('');
  const [modalTramite, setModalTramite] = useState(null);
  const [parentesco, setParentesco] = useState('');
  const [identidadComprobada, setIdentidadComprobada] = useState(false);
  const [documentacionComprobada, setDocumentacionComprobada] = useState(false);
  const [motivoTramite, setMotivoTramite] = useState('');
  const [procesandoTramite, setProcesandoTramite] = useState(false);
  const [documentos, setDocumentos] = useState([]);
  const [cargandoDocumentos, setCargandoDocumentos] = useState(false);
  const [errorDocumentos, setErrorDocumentos] = useState('');
  const [avisoDocumentos, setAvisoDocumentos] = useState('');
  const [busquedaDocumentos, setBusquedaDocumentos] = useState('');
  const [filtroDocumentos, setFiltroDocumentos] = useState('todos');
  const [procesandoDocumento, setProcesandoDocumento] = useState(false);
  const [decisionDocumento, setDecisionDocumento] = useState('Validado');
  const [revisionConfirmada, setRevisionConfirmada] = useState(false);
  const [grados, setGrados] = useState([]);
  const [periodoGrados, setPeriodoGrados] = useState('');
  // Las aulas de otros periodos se mantienen separadas de las usadas por matrículas y reportes.
  const [gradosPeriodo, setGradosPeriodo] = useState([]);
  const [cargandoGradosPeriodo, setCargandoGradosPeriodo] = useState(false);
  const [usuarios, setUsuarios] = useState([]);
  const [periodos, setPeriodos] = useState([]);
  const [cargandoPeriodos, setCargandoPeriodos] = useState(false);
  const [errorPeriodo, setErrorPeriodo] = useState('');
  const [avisoPeriodo, setAvisoPeriodo] = useState('');
  const [guardandoPeriodo, setGuardandoPeriodo] = useState(false);
  const [activandoPeriodo, setActivandoPeriodo] = useState(null);
  const [busquedaGlobal, setBusquedaGlobal] = useState('');
  const [moduloActivo, setModuloActivo] = useState('panel');
  const [eventosAuditoria, setEventosAuditoria] = useState([]);
  const [cargandoAuditoria, setCargandoAuditoria] = useState(false);
  const [errorAuditoria, setErrorAuditoria] = useState('');
  const [busquedaAuditoria, setBusquedaAuditoria] = useState('');
  const [paginaAuditoria, setPaginaAuditoria] = useState(1);
  const [filtroAvisos, setFiltroAvisos] = useState('todos');


  const [mostrarModalGrado, setMostrarModalGrado] = useState(false);
  const [mostrarModalObservarDoc, setMostrarModalObservarDoc] = useState(false);
  const [mostrarModalUsuario, setMostrarModalUsuario] = useState(false);
  const [versionUsuarios, setVersionUsuarios] = useState(0);
  const [mostrarModalPeriodo, setMostrarModalPeriodo] = useState(false);

  const [nuevoGrado, setNuevoGrado] = useState({ grado: '', seccion: '', turno: '', capacidad: 30 });
  const [gradoEdicion, setGradoEdicion] = useState(null);
  const [guardandoGrado, setGuardandoGrado] = useState(false);
  const [errorGrado, setErrorGrado] = useState('');
  const [avisoGrado, setAvisoGrado] = useState('');
  const [filtroGrado, setFiltroGrado] = useState('todos');
  const [filtroTurno, setFiltroTurno] = useState('todos');
  const [busquedaGrados, setBusquedaGrados] = useState('');
  const [nuevoUsuario, setNuevoUsuario] = useState({ nombres: '', correo: '', password: '', rol: 'Secretaria' });
  const [nuevoPeriodo, setNuevoPeriodo] = useState({ nombre_periodo: '', fecha_inicio: '', fecha_fin: '' });
  const [documentoSeleccionado, setDocumentoSeleccionado] = useState(null);
  const [aulaSeleccionada, setAulaSeleccionada] = useState('');
  const [motivoObservacionDoc, setMotivoObservacionDoc] = useState('');

  const navigate = useNavigate();

  // Las estadísticas y acciones se basan en solicitudes_matricula.
  const cargarSolicitudes = async () => {
    setCargandoSolicitudes(true);
    setErrorSolicitudes('');
    try {
      const respuesta = await authFetch('http://localhost:3000/api/matriculas');
      const datos = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) {
        throw new Error(datos.error || `Error HTTP ${respuesta.status}`);
      }
      if (!Array.isArray(datos)) {
        throw new Error('La API de matrículas no devolvió una lista.');
      }
      setSolicitudes(datos);
    } catch (error) {
      setErrorSolicitudes(error.message || 'No se pudieron cargar las matrículas.');
      console.error('Error en solicitudes:', error);
    } finally {
      setCargandoSolicitudes(false);
    }
  };

  // Datos del periodo activo: permanecen independientes de la vista de configuración.
  // Matrículas, reportes y otros módulos continúan usando exclusivamente `grados`.
  const cargarGrados = async () => {
    try {
      const respuesta = await authFetch('http://localhost:3000/api/grados');
      const datos = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok || !Array.isArray(datos)) {
        throw new Error(datos.error || `Error HTTP ${respuesta.status}`);
      }
      setGrados(datos);
    } catch (error) {
      console.error('Error al consultar secciones:', error);
      setErrorGrado(error.message || 'No se pudieron consultar las secciones.');
    }
  };

  // Consulta exclusiva para Grados y secciones. No cambia las aulas del periodo activo.
  const cargarGradosDePeriodo = async (idPeriodo) => {
    if (!idPeriodo) {
      setGradosPeriodo([]);
      await cargarGrados();
      return;
    }

    setCargandoGradosPeriodo(true);
    setGradosPeriodo([]);
    setErrorGrado('');
    try {
      const respuesta = await authFetch(
        `http://localhost:3000/api/grados?id_periodo=${encodeURIComponent(idPeriodo)}`
      );
      const datos = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok || !Array.isArray(datos)) {
        throw new Error(datos.error || `Error HTTP ${respuesta.status}`);
      }

      // Protección: si la API no devuelve el periodo de cada fila,
      // no mostramos datos de 2026 como si pertenecieran a 2027.
      if (datos.some(a => Number(a.id_periodo) !== Number(idPeriodo))) {
        throw new Error(
          'La API de grados todavía no confirma la separación por periodo. ' +
          'Debemos actualizar gradoController.js antes de configurar este año.'
        );
      }

      setGradosPeriodo(datos);
    } catch (error) {
      console.error('Error consultando aulas del periodo:', error);
      setErrorGrado(error.message || 'No se pudieron consultar las aulas del periodo.');
    } finally {
      setCargandoGradosPeriodo(false);
    }
  };

  const cargarDocumentos = async () => {
    setCargandoDocumentos(true);
    setErrorDocumentos('');
    try {
      const respuesta = await authFetch('http://localhost:3000/api/documentos');
      const datos = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) throw new Error(datos.error || `Error HTTP ${respuesta.status}`);
      if (!Array.isArray(datos)) throw new Error('El servidor no devolvió una lista de documentos.');
      setDocumentos(datos);
    } catch (error) {
      setErrorDocumentos(error.message || 'No se pudieron cargar los documentos.');
    } finally {
      setCargandoDocumentos(false);
    }
  };

  const cargarPeriodos = async () => {
    setCargandoPeriodos(true);
    try {
      const respuesta = await authFetch('http://localhost:3000/api/periodos');
      const datos = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) {
        throw new Error(datos.error || `Error HTTP ${respuesta.status}`);
      }
      if (!Array.isArray(datos)) {
        throw new Error('La API de periodos no devolvió una lista.');
      }
      setPeriodos(datos);
      setErrorPeriodo('');
    } catch (error) {
      setErrorPeriodo(error.message || 'No se pudieron cargar los periodos.');
    } finally {
      setCargandoPeriodos(false);
    }
  };

  const cargarEstudiantes = async () => {
    setCargandoEstudiantes(true);
    setErrorEstudiantes('');
    try {
      const respuesta = await authFetch('http://localhost:3000/api/estudiantes');
      const datos = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) throw new Error(datos.error || `Error HTTP ${respuesta.status}`);
      if (!Array.isArray(datos)) throw new Error('La API no devolvió una lista de estudiantes.');
      setEstudiantes(datos);
    } catch (error) {
      setErrorEstudiantes(error.message || 'No se pudo consultar el padrón.');
    } finally {
      setCargandoEstudiantes(false);
    }
  };

  const cargarApoderados = async () => {
    setCargandoApoderados(true);
    setErrorApoderados('');
    try {
      const respuesta = await authFetch('http://localhost:3000/api/apoderados/directorio');
      const datos = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok || !Array.isArray(datos)) {
        throw new Error(datos.error || `Error HTTP ${respuesta.status}`);
      }
      setApoderados(datos);
    } catch (error) {
      setErrorApoderados(error.message || 'No fue posible obtener apoderados.');
    } finally {
      setCargandoApoderados(false);
    }
  };

  const cargarDatos = () => {
    cargarSolicitudes();
    cargarEstudiantes();
    cargarApoderados();
    cargarDocumentos();
    cargarGrados();
    if (esAdmin) {
      authFetch('http://localhost:3000/api/usuarios')
        .then(res => res.json()).then(setUsuarios).catch(console.error);
    } else {
      setUsuarios([]);
    }
    cargarPeriodos();
  };

  const cargarAuditoria = async () => {
    if (!esAdmin) return;
    setCargandoAuditoria(true);
    setErrorAuditoria('');
    try {
      const respuesta = await authFetch('http://localhost:3000/api/matriculas/auditoria');
      const datos = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) throw new Error(datos.error || `Error HTTP ${respuesta.status}`);
      if (!Array.isArray(datos)) throw new Error('La API de auditoría no devolvió una lista.');
      setEventosAuditoria(datos);
    } catch (error) {
      setErrorAuditoria(error.message || 'No se pudo consultar el historial.');
    } finally {
      setCargandoAuditoria(false);
    }
  };

  useEffect(() => { cargarDatos(); }, []);
  useEffect(() => {
    if (moduloActivo === 'auditoria' && esAdmin) cargarAuditoria();
  }, [moduloActivo, esAdmin]);

  useEffect(() => { setBusquedaGlobal(''); }, [moduloActivo]);

  // Todas las decisiones quedan registradas por el backend, no por /api/estudiantes.
  const abrirTramite = (tipo, solicitud) => {
    setModalTramite({ tipo, solicitud });
    setMotivoTramite('');
    setParentesco('');
    setIdentidadComprobada(false);
    setDocumentacionComprobada(false);
    setAulaSeleccionada('');
    setErrorSolicitudes('');
    setAvisoTramite('');
  };

  const ejecutarTramite = async (tipo, solicitud, datos = {}) => {
    if (procesandoTramite) return;
    setProcesandoTramite(true);
    setErrorSolicitudes('');
    setAvisoTramite('');
    const acciones = {
      revisar: { ruta: 'revision', body: { estado: 'en_revision' } },
      observar: { ruta: 'revision', body: { estado: 'observada', observacion: datos.observacion } },
      verificar: { ruta: 'vinculo', body: { parentesco: datos.parentesco } },
      aprobar: { ruta: 'aprobar', body: { id_aula: Number(datos.id_aula) } },
      rechazar: { ruta: 'rechazar', body: { observacion: datos.observacion } }
    };
    const accion = acciones[tipo];
    if (!accion || !solicitud?.id_solicitud) {
      setErrorSolicitudes('Operación o solicitud inválida.');
      setProcesandoTramite(false);
      return;
    }
    try {
      const respuesta = await authFetch(
        `http://localhost:3000/api/matriculas/${solicitud.id_solicitud}/${accion.ruta}`,
        { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(accion.body) }
      );
      const contenido = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) {
        if (respuesta.status === 404 && !contenido.error) {
          throw new Error('Esta operación no está disponible en el backend activo. Reinicia node server.js y vuelve a intentarlo.');
        }
        throw new Error(contenido.error || `Error HTTP ${respuesta.status}`);
      }
      setModalTramite(null);
      setAvisoTramite(contenido.mensaje || 'Operación guardada correctamente.');
      cargarDatos();
    } catch (error) {
      setErrorSolicitudes(error.message || 'No se pudo completar la operación.');
      console.error('Error al actualizar matrícula:', error);
    } finally {
      setProcesandoTramite(false);
    }
  };

  const confirmarTramite = (e) => {
    e.preventDefault();
    if (!modalTramite) return;
    const tipo = modalTramite.tipo;
    if ((tipo === 'observar' || tipo === 'rechazar') && !motivoTramite.trim()) {
      setErrorSolicitudes('Debes indicar un motivo.');
      return;
    }
    if (tipo === 'aprobar' && !aulaSeleccionada) {
      setErrorSolicitudes('Selecciona una sección con vacantes.');
      return;
    }
    if (tipo === 'verificar' && (!parentesco || !identidadComprobada || !documentacionComprobada)) {
      setErrorSolicitudes('Debes comprobar la identidad, revisar los documentos y elegir el parentesco antes de confirmar.');
      return;
    }
    ejecutarTramite(tipo, modalTramite.solicitud, {
      observacion: motivoTramite.trim(),
      id_aula: aulaSeleccionada,
      parentesco
    });
  };

  const abrirRevisionDocumento = (doc) => {
    setDocumentoSeleccionado(doc);
    setMostrarModalObservarDoc(true);
    setDecisionDocumento(doc.tiene_archivo ? 'Validado' : 'Observado');
    setRevisionConfirmada(false);
    setMotivoObservacionDoc('');
    setErrorDocumentos('');
    setAvisoDocumentos('');
  };

  const cerrarRevisionDocumento = () => {
    if (procesandoDocumento) return;
    setMostrarModalObservarDoc(false);
    setDocumentoSeleccionado(null);
    setMotivoObservacionDoc('');
    setRevisionConfirmada(false);
  };

  const descargarDocumento = async (doc) => {
    if (!doc?.tiene_archivo) return;
    setErrorDocumentos('');
    setProcesandoDocumento(true);
    try {
      const respuesta = await authFetch(`http://localhost:3000/api/documentos/${doc.id_documento}/archivo`);
      if (!respuesta.ok) {
        const datos = await respuesta.json().catch(() => ({}));
        throw new Error(datos.error || `No se pudo obtener el archivo (HTTP ${respuesta.status}).`);
      }
      const archivo = await respuesta.blob();
      const urlTemporal = URL.createObjectURL(archivo);
      const enlace = document.createElement('a');
      enlace.href = urlTemporal;
      enlace.download = (doc.archivo_nombre || `documento-${doc.id_documento}`)
        .replace(/[^\p{L}\p{N}._ -]/gu, '_').slice(0, 120);
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      setTimeout(() => URL.revokeObjectURL(urlTemporal), 60000);
    } catch (error) {
      setErrorDocumentos(error.message || 'No se pudo descargar el archivo.');
    } finally {
      setProcesandoDocumento(false);
    }
  };

  const confirmarObservacionDoc = async (e) => {
    e.preventDefault();
    if (!documentoSeleccionado || procesandoDocumento) return;
    if (decisionDocumento === 'Validado' && (!documentoSeleccionado.tiene_archivo || !revisionConfirmada)) {
      setErrorDocumentos('Para validar debes descargar o examinar el archivo y confirmar su revisión.');
      return;
    }
    if (decisionDocumento === 'Observado' && !motivoObservacionDoc.trim()) {
      setErrorDocumentos('Indica el motivo de la observación.');
      return;
    }
    setProcesandoDocumento(true);
    setErrorDocumentos('');
    try {
      const respuesta = await authFetch(`http://localhost:3000/api/documentos/${documentoSeleccionado.id_documento}/estado`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: decisionDocumento, observacion: decisionDocumento === 'Observado' ? motivoObservacionDoc.trim() : '' })
      });
      const datos = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) throw new Error(datos.error || `Error HTTP ${respuesta.status}`);
      setMostrarModalObservarDoc(false);
      setDocumentoSeleccionado(null);
      setMotivoObservacionDoc('');
      setRevisionConfirmada(false);
      setAvisoDocumentos(datos.mensaje || 'Decisión registrada correctamente.');
      await cargarDocumentos();
    } catch (error) {
      setErrorDocumentos(error.message || 'No se pudo registrar la revisión.');
    } finally {
      setProcesandoDocumento(false);
    }
  };

  const abrirNuevaSeccion = () => {
    setGradoEdicion(null);
    setNuevoGrado({ grado: '', seccion: '', turno: '', capacidad: 30 });
    setErrorGrado('');
    setAvisoGrado('');
    setMostrarModalGrado(true);
  };

  const abrirEditarSeccion = (aula) => {
    setGradoEdicion(aula);
    setNuevoGrado({
      grado: aula.grado || '',
      seccion: aula.seccion || '',
      turno: aula.turno || '',
      capacidad: Number(aula.capacidad) || 30
    });
    setErrorGrado('');
    setAvisoGrado('');
    setMostrarModalGrado(true);
  };

  const cerrarModalGrado = () => {
    if (guardandoGrado) return;
    setMostrarModalGrado(false);
    setGradoEdicion(null);
    setErrorGrado('');
  };

  const guardarNuevaSeccion = async (e) => {
    e.preventDefault();
    if (guardandoGrado) return;
    if (!gradoEdicion && periodoGrados && periodoAulasSeleccionado?.estado !== 'Activo') {
      setErrorGrado('Para crear una sección institucional, selecciona primero el periodo activo.');
      return;
    }
    const capacidad = Number(nuevoGrado.capacidad);
    if (!nuevoGrado.grado || !/^[A-Z]$/.test(nuevoGrado.seccion.trim().toUpperCase()) ||
      !Number.isInteger(capacidad) || capacidad < 1 || capacidad > 30 ||
      !['', 'Mañana', 'Tarde'].includes(nuevoGrado.turno)) {
      setErrorGrado('Revisa los datos: sección de una sola letra (A–Z) y capacidad entre 1 y 30.');
      return;
    }
    setGuardandoGrado(true);
    setErrorGrado('');
    try {
      const url = gradoEdicion
        ? `http://localhost:3000/api/grados/${gradoEdicion.id_aula}`
        : 'http://localhost:3000/api/grados';
      const respuesta = await authFetch(url, {
        method: gradoEdicion ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(gradoEdicion && periodoGrados
            ? { id_periodo: Number(periodoGrados) }
            : {}),
          grado: nuevoGrado.grado,
          seccion: nuevoGrado.seccion.trim().toUpperCase(),
          turno: nuevoGrado.turno || null,
          capacidad
        })
      });
      const contenido = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) {
        throw new Error(contenido.error || `Error HTTP ${respuesta.status}`);
      }
      setMostrarModalGrado(false);
      setGradoEdicion(null);
      setAvisoGrado(contenido.mensaje || 'Sección guardada correctamente.');
      // Actualizar los datos del periodo activo y la vista seleccionada.
      await cargarGrados();
      if (periodoGrados) await cargarGradosDePeriodo(periodoGrados);
    } catch (error) {
      setErrorGrado(error.message || 'No se pudo guardar la sección.');
    } finally {
      setGuardandoGrado(false);
    }
  };

  const [guardandoNuevoUsuario, setGuardandoNuevoUsuario] = useState(false);
  const [errorNuevoUsuario, setErrorNuevoUsuario] = useState('');

  const guardarNuevoUsuario = async (e) => {
    e.preventDefault();
    if (guardandoNuevoUsuario) return;
    setGuardandoNuevoUsuario(true);
    setErrorNuevoUsuario('');
    try {
      const respuesta = await authFetch('http://localhost:3000/api/usuarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nuevoUsuario)
      });
      const datos = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) throw new Error(datos.error || `No se pudo crear el usuario (HTTP ${respuesta.status}).`);
      setMostrarModalUsuario(false);
      setNuevoUsuario({ nombres: '', correo: '', password: '', rol: 'Secretaria' });
      setVersionUsuarios(v => v + 1);
      cargarDatos();
    } catch (error) {
      setErrorNuevoUsuario(error.message || 'No se pudo crear la cuenta.');
    } finally {
      setGuardandoNuevoUsuario(false);
    }
  };

  // Periodos: las respuestas HTTP de error nunca se tratan como éxito.
  const guardarNuevoPeriodo = async (e) => {
    e.preventDefault();
    if (guardandoPeriodo) return;

    setGuardandoPeriodo(true);
    setErrorPeriodo('');
    setAvisoPeriodo('');

    try {
      const nombre = nuevoPeriodo.nombre_periodo.trim();
      if (!nombre || !nuevoPeriodo.fecha_inicio || !nuevoPeriodo.fecha_fin) {
        throw new Error('Completa el nombre y ambas fechas.');
      }
      if (nuevoPeriodo.fecha_fin < nuevoPeriodo.fecha_inicio) {
        throw new Error('La fecha final no puede ser anterior a la inicial.');
      }
      const respuesta = await authFetch('http://localhost:3000/api/periodos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...nuevoPeriodo, nombre_periodo: nombre })
      });
      const datos = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) {
        throw new Error(datos.error || `Error HTTP ${respuesta.status}`);
      }
      setMostrarModalPeriodo(false);
      setNuevoPeriodo({ nombre_periodo: '', fecha_inicio: '', fecha_fin: '' });
      setAvisoPeriodo('Periodo registrado. Permanece cerrado hasta su activación autorizada.');
      await cargarPeriodos();
    } catch (error) {
      setErrorPeriodo(error.message || 'No se pudo registrar el periodo.');
    } finally {
      setGuardandoPeriodo(false);
    }
  };

  const activarPeriodoEscolar = async (id_periodo) => {
    if (activandoPeriodo !== null) return;
    setActivandoPeriodo(id_periodo);
    setErrorPeriodo('');
    setAvisoPeriodo('');
    try {
      const respuesta = await authFetch(`http://localhost:3000/api/periodos/${id_periodo}/activar`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' }
      });
      const datos = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) {
        throw new Error(datos.error || `Error HTTP ${respuesta.status}`);
      }
      setAvisoPeriodo(datos.mensaje || 'Periodo activado correctamente.');
      await cargarPeriodos();
      await cargarGrados();
      await cargarSolicitudes();
      if (periodoGrados) await cargarGradosDePeriodo(periodoGrados);
    } catch (error) {
      setErrorPeriodo(error.message || 'No se pudo activar el periodo.');
    } finally {
      setActivandoPeriodo(null);
    }
  };

  const exportarExcel = async () => {
    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Solicitudes');
      worksheet.mergeCells('A1:H1');
      const titulo = worksheet.getCell('A1');
      titulo.value = 'I.E. San Luis Gonzaga - Solicitudes de Matrícula';
      titulo.font = { name: 'Arial', size: 16, bold: true, color: { argb: 'FF1A365D' } };
      titulo.alignment = { horizontal: 'center', vertical: 'middle' };
      worksheet.mergeCells('A2:H2');
      worksheet.getCell('A2').value = `Fecha de generación: ${new Date().toLocaleString('es-PE')}`;
      worksheet.getCell('A2').alignment = { horizontal: 'center' };
      worksheet.getRow(4).values = [
        'N° solicitud', 'DNI estudiante', 'Estudiante', 'Grado',
        'Apoderado', 'Periodo', 'Tipo de matrícula', 'Estado'
      ];
      worksheet.getRow(4).eachCell(cell => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF10213D' } };
        cell.font = { color: { argb: 'FFFFFFFF' }, bold: true };
      });
      solicitudes.forEach(s => worksheet.addRow([
        s.id_solicitud,
        s.numero_documento || '-',
        [s.apellido_paterno, s.apellido_materno, s.primer_nombre, s.segundo_nombre].filter(Boolean).join(' '),
        s.grado_solicitado || s.grado || '-',
        [s.nombres_apoderado, s.apellidos_apoderado].filter(Boolean).join(' '),
        s.nombre_periodo || '-',
        s.tipo_matricula || '-',
        s.estado || '-'
      ]));
      worksheet.columns.forEach((column, index) => {
        column.width = [16, 20, 39, 18, 34, 22, 22, 20][index];
      });
      worksheet.autoFilter = 'A4:H4';
      const buffer = await workbook.xlsx.writeBuffer();
      saveAs(new Blob([buffer]), 'Solicitudes_Matricula_SLG.xlsx');
    } catch (error) {
      console.error('Error exportando Excel:', error);
      setErrorSolicitudes('No se pudo generar el reporte Excel.');
    }
  };

  const textoBusq = busquedaGlobal.toLowerCase();
  const busquedaLocal = busquedaMatriculas.trim().toLocaleLowerCase('es');
  const solicitudesFiltradas = solicitudes.filter(s => {
    const cumpleEstado = filtroEstado === 'todos' || s.estado === filtroEstado;
    const campos = [s.id_solicitud, s.numero_documento, s.primer_nombre,
    s.segundo_nombre, s.apellido_paterno, s.apellido_materno, s.nombre_periodo,
    s.nombres_apoderado, s.apellidos_apoderado, s.grado_solicitado,
    s.tipo_matricula, s.estado].filter(v => v != null).join(' ').toLowerCase();
    return cumpleEstado && campos.includes(textoBusq) && campos.includes(busquedaLocal);
  });
  const estudiantesFiltrados = estudiantes.filter(est => (est.numero_documento && est.numero_documento.toLowerCase().includes(textoBusq)) || (est.apellido_paterno && est.apellido_paterno.toLowerCase().includes(textoBusq)) || (est.primer_nombre && est.primer_nombre.toLowerCase().includes(textoBusq)) || (est.grado && est.grado.toLowerCase().includes(textoBusq)) || (est.estado && est.estado.toLowerCase().includes(textoBusq)));
  const documentosFiltrados = documentos.filter(doc => {
    const estado = estadoVisibleDocumento(doc);
    const cumpleEstado = filtroDocumentos === 'todos' || estado.filtro === filtroDocumentos;
    const cadena = [doc.id_documento, doc.primer_nombre, doc.apellido_paterno,
    doc.numero_documento, doc.tipo_documento, doc.archivo_nombre, doc.estado]
      .filter(x => x != null).join(' ').toLocaleLowerCase('es-PE');
    return cumpleEstado && cadena.includes(textoBusq) && cadena.includes(busquedaDocumentos.trim().toLocaleLowerCase('es-PE'));
  });
  const documentosSinArchivo = documentos.filter(d => !d.tiene_archivo).length;
  const documentosValidados = documentos.filter(d => d.estado === 'Validado' && d.tiene_archivo).length;
  const documentosObservados = documentos.filter(d => d.estado === 'Observado' && d.tiene_archivo).length;
  const gradosFiltrados = grados.filter(aula => (aula.grado && aula.grado.toLowerCase().includes(textoBusq)) || (aula.seccion && aula.seccion.toLowerCase().includes(textoBusq)));
  const buscarAula = busquedaGrados.trim().toLocaleLowerCase('es-PE');
  const gradosVista = periodoGrados ? gradosPeriodo : grados;
  const periodoAulasSeleccionado = periodos.find(
    p => String(p.id_periodo) === periodoGrados
  );
  // La edición de turnos y capacidad es independiente por periodo.
  // Las aulas base (grado y letra) son compartidas y no se crean desde un año cerrado.
  const permiteEditarAulas = !cargandoGradosPeriodo && (
    !periodoGrados || (
      gradosPeriodo.length > 0 &&
      gradosPeriodo.every(a => Number(a.id_periodo) === Number(periodoGrados))
    )
  );
  const permiteCrearAulas = !periodoGrados || periodoAulasSeleccionado?.estado === 'Activo';
  const edicionDePeriodoCerrado = Boolean(
    gradoEdicion && periodoGrados && periodoAulasSeleccionado?.estado !== 'Activo'
  );
  const aulasVisibles = gradosVista.filter(aula => {
    const coincideGrado = filtroGrado === 'todos' || aula.grado === filtroGrado;
    const coincideTurno = filtroTurno === 'todos' ||
      (filtroTurno === 'pendiente' ? !aula.turno : aula.turno === filtroTurno);
    const coincideBusqueda = [aula.grado, aula.seccion, aula.turno, aula.id_aula]
      .filter(v => v != null).join(' ').toLocaleLowerCase('es-PE').includes(buscarAula);
    return coincideGrado && coincideTurno && coincideBusqueda;
  });
  const aulasManana = gradosVista.filter(a => a.turno === 'Mañana').length;
  const aulasTarde = gradosVista.filter(a => a.turno === 'Tarde').length;
  const aulasSinTurno = gradosVista.filter(a => !a.turno).length;

  const periodosFiltrados = periodos.filter(per => (per.nombre_periodo && per.nombre_periodo.toLowerCase().includes(textoBusq)) || (per.estado && per.estado.toLowerCase().includes(textoBusq)));
  const usuariosFiltrados = usuarios.filter(usr => (usr.nombres && usr.nombres.toLowerCase().includes(textoBusq)) || (usr.email && usr.email.toLowerCase().includes(textoBusq)) || (usr.rol && usr.rol.toLowerCase().includes(textoBusq)) || (usr.estado && usr.estado.toLowerCase().includes(textoBusq)));

  // El panel y los gráficos cuentan solicitudes, no filas de alumnos.
  const total = solicitudes.length;
  const aprobadasCount = solicitudes.filter(s => s.estado === 'aprobada').length;
  const procesoCount = solicitudes.filter(s => ['pendiente', 'en_revision'].includes(s.estado)).length;
  const observadasCount = solicitudes.filter(s => s.estado === 'observada').length;
  const rechazadasCount = solicitudes.filter(s => s.estado === 'rechazada').length;

  const totalVacantes = grados.reduce((sum, g) => sum + (Number(g.capacidad) || 0), 0);
  const totalOcupadas = grados.reduce((sum, g) => sum + (Number(g.matriculados) || 0), 0);
  const vacantesDisponibles = Math.max(0, totalVacantes - totalOcupadas);
  const tasaOcupacion = totalVacantes > 0 ? ((totalOcupadas / totalVacantes) * 100).toFixed(1) : 0;

  const pieData = [
    { name: 'Aprobadas', value: aprobadasCount, color: '#06cdb8' },
    { name: 'En proceso', value: procesoCount, color: '#2685f6' },
    { name: 'Observadas', value: observadasCount, color: '#f59e0b' },
    { name: 'Rechazadas', value: rechazadasCount, color: '#ef4444' }
  ];
  const gradosList = ['1° Sec', '2° Sec', '3° Sec', '4° Sec', '5° Sec'];
  const barData = gradosList.map(grado => ({
    name: grado,
    val: solicitudes.filter(s => (s.grado_solicitado || s.grado) === grado).length
  }));

  // Vista rápida: utiliza exclusivamente las solicitudes obtenidas de la API.
  // No cambia expedientes ni estados; la ordenación no muta el estado de React.
  const solicitudesRecientes = [...solicitudes]
    .sort((a, b) => Number(b.id_solicitud || 0) - Number(a.id_solicitud || 0))
    .slice(0, 5);

  const coloresEstado = {
    pendiente: { fondo: '#fef3c7', letra: '#92400e', nombre: 'Pendiente' },
    en_revision: { fondo: '#dbeafe', letra: '#1d4ed8', nombre: 'En revisión' },
    observada: { fondo: '#ffedd5', letra: '#9a3412', nombre: 'Observada' },
    aprobada: { fondo: '#d1fae5', letra: '#047857', nombre: 'Aprobada' },
    rechazada: { fondo: '#fee2e2', letra: '#b91c1c', nombre: 'Rechazada' }
  };

  const MenuItem = ({ id, icon: Icon, text }) => (
    <button
      type="button"
      className={`admin-nav-item ${moduloActivo === id ? 'is-active' : ''}`}
      onClick={() => setModuloActivo(id)}
      aria-current={moduloActivo === id ? 'page' : undefined}
      title={text}
    >
      <Icon size={18} strokeWidth={1.9} />
      <span>{text}</span>
    </button>
  );

  // Auditoría: únicamente acciones de matrículas registradas en historial_solicitud.
  const auditoriaFiltrada = eventosAuditoria.filter(evento =>
    [evento.id_historial, evento.id_solicitud, evento.responsable,
    evento.rol, evento.estado_anterior, evento.estado_nuevo, evento.observacion]
      .filter(valor => valor !== null && valor !== undefined)
      .join(' ').toLocaleLowerCase('es-PE')
      .includes(busquedaAuditoria.trim().toLocaleLowerCase('es-PE'))
  );
  const totalPaginasAuditoria = Math.max(1, Math.ceil(auditoriaFiltrada.length / 10));
  const paginaActualAuditoria = Math.min(paginaAuditoria, totalPaginasAuditoria);
  const auditoriaVisible = auditoriaFiltrada.slice(
    (paginaActualAuditoria - 1) * 10, paginaActualAuditoria * 10
  );
  const solicitudesAviso = solicitudes
    .filter(s => ['pendiente', 'observada', 'en_revision'].includes(s.estado))
    .map(s => ({
      clave: `mat-${s.id_solicitud}`, tipo: 'matriculas',
      titulo: s.estado === 'observada' ? 'Solicitud observada' :
        s.estado === 'pendiente' ? 'Solicitud pendiente de revisión' : 'Solicitud en revisión',
      detalle: `Expediente #${s.id_solicitud} · ${[s.primer_nombre, s.apellido_paterno].filter(Boolean).join(' ') || 'Estudiante'}`,
      seccion: 'matriculas'
    }));
  const documentosAviso = documentos
    .filter(d => !d.tiene_archivo || d.estado === 'Observado' || d.estado === 'Pendiente')
    .map(d => ({
      clave: `doc-${d.id_documento}`, tipo: 'documentos',
      titulo: !d.tiene_archivo ? 'Registro sin archivo adjunto' :
        d.estado === 'Observado' ? 'Documento observado' : 'Documento por revisar',
      detalle: `${d.tipo_documento || 'Documento'} · ${[d.primer_nombre, d.apellido_paterno].filter(Boolean).join(' ') || 'Estudiante'}`,
      seccion: 'documentos'
    }));
  const avisosActivos = [...solicitudesAviso, ...documentosAviso];
  const avisosVisibles = avisosActivos.filter(a => filtroAvisos === 'todos' || a.tipo === filtroAvisos);
  const periodoVigente = periodos.find(p => p.estado === 'Activo');
  const mostrarFechaAuditoria = (fecha) => fecha
    ? new Date(fecha).toLocaleString('es-PE', { timeZone: 'America/Lima', dateStyle: 'short', timeStyle: 'short' })
    : 'Sin fecha';

  const estilosImpresion = `
    @media print {
      body * { visibility: hidden; }
      #seccion-reporte, #seccion-reporte * { visibility: visible; }
      #seccion-reporte { position: absolute; left: 0; top: 0; width: 100%; padding: 20px; box-sizing: border-box; }
      .no-print { display: none !important; }
      .solo-impresion { display: block !important; }
      .ocultar-sombra { box-shadow: none !important; border: 1px solid #ddd !important; }
    }
  `;

  return (
    <div className="admin-premium" style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#f8fafc', fontFamily: 'Segoe UI, sans-serif' }}>
      <style>{estilosImpresion}</style>
      <style>{ESTILOS_ADMIN_OPERACIONES}</style>

      {/* SIDEBAR */}
      <div className="no-print admin-sidebar" style={{ width: '260px', backgroundColor: '#0f172a', color: 'white', display: 'flex', flexDirection: 'column' }}>
        <div className="admin-brand" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '10px', borderBottom: '1px solid #1e293b' }}>
          <div className="admin-brand-icon"><GraduationCap size={25} strokeWidth={1.8} /></div>
          <div className="admin-brand-name"><h3>San Luis Gonzaga</h3><p>{modoSecretaria ? 'Atención de Secretaría' : 'Gestión institucional'}</p></div>
        </div>
        <div className="admin-nav" style={{ padding: '20px 15px', overflowY: 'auto', flex: 1 }}>
          <div className="admin-nav-label">PRINCIPAL</div>
          <MenuItem id="panel" icon={Home} text="Panel principal" />
          <div className="admin-nav-label admin-nav-label-spaced">GESTIÓN ACADÉMICA</div>
          <MenuItem id="matriculas" icon={FileText} text="Matrículas" />
          <MenuItem id="estudiantes" icon={Users} text="Estudiantes" />
          <MenuItem id="apoderados" icon={UserPlus} text="Apoderados" />
          <MenuItem id="documentos" icon={Folder} text="Documentos" />
          {esAdmin && <MenuItem id="grados" icon={Layers} text="Grados y secciones" />}

          {/* MÓDULOS RESTRINGIDOS: SOLO EL ADMIN LOS VE */}
          {esAdmin && <MenuItem id="periodos" icon={Calendar} text="Periodos académicos" />}
          {esAdmin && <MenuItem id="usuarios" icon={Shield} text="Usuarios y roles" />}

          <div className="admin-nav-label admin-nav-label-spaced">ADMINISTRACIÓN</div>
          <MenuItem id="reportes" icon={FileBarChart} text="Reportes" />

          {/* MÓDULOS RESTRINGIDOS: SOLO EL ADMIN LOS VE */}
          {esAdmin && <MenuItem id="auditoria" icon={Activity} text="Auditoría del sistema" />}

          <MenuItem id="notificaciones" icon={Bell} text="Notificaciones" />

          {esAdmin && <MenuItem id="configuracion" icon={Settings} text="Configuración" />}
        </div>
      </div>

      <div className="admin-workspace" style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>

        {/* HEADER CON NOMBRE REAL DEL USUARIO LOGUEADO */}
        <div className="no-print admin-header" style={{ height: '70px', backgroundColor: 'white', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 30px' }}>
          <div className="admin-header-title">
            <strong>Sistema de Matrícula</strong>
            <small>{modoSecretaria ? 'Área de Secretaría' : 'Gestión institucional'}</small>
          </div>
          <div className="admin-search" style={{ display: 'flex', alignItems: 'center', backgroundColor: '#f1f5f9', padding: '8px 15px', borderRadius: '20px', width: '400px' }}>
            <Search size={18} color="#94a3b8" />
            <input type="text" placeholder="Búsqueda avanzada global..." value={busquedaGlobal} onChange={(e) => setBusquedaGlobal(e.target.value)} style={{ border: 'none', backgroundColor: 'transparent', outline: 'none', marginLeft: '10px', width: '100%' }} />
            {busquedaGlobal && <X size={16} color="#94a3b8" style={{ cursor: 'pointer' }} onClick={() => setBusquedaGlobal('')} />}
          </div>
          <div className="admin-header-actions">
            <span className="admin-online"><span /> {modoSecretaria ? 'Área de Secretaría' : 'Área interna'}</span>
            <div className="admin-user">
              <div className="admin-user-info">
                <strong>{usuarioActual.nombres || 'Usuario'}</strong>
                <small>{usuarioActual.rol || 'Personal'}</small>
              </div>
              <div className="admin-avatar">
                {usuarioActual.nombres ? usuarioActual.nombres.charAt(0).toUpperCase() : 'U'}
              </div>
            </div>
            <button
              type="button"
              className="admin-logout"
              onClick={() => { setAutorizado(false); navigate('/login', { replace: true }); }}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>

        <div className="admin-content" style={{ padding: '30px', overflowY: 'auto', flex: 1, position: 'relative' }}>

          {/* MÓDULOS */}
          {moduloActivo === 'panel' && (
            <>
              <section className="admin-hero">
                <div className="admin-hero-copy">
                  <span className="admin-hero-kicker">{modoSecretaria ? 'ATENCIÓN DE MATRÍCULAS' : 'PLATAFORMA DE GESTIÓN ESCOLAR'}</span>
                  <h1>{modoSecretaria ? 'Mesa de trabajo de Secretaría' : 'Centro de control institucional'}</h1>
                  <p>{modoSecretaria
                    ? 'Recibe solicitudes de matrícula, revisa documentos y parentescos, registra observaciones y tramita aprobaciones conforme a los permisos autorizados.'
                    : 'Supervisa el registro académico de secundaria de varones y accede a las herramientas de gestión en un solo lugar. Turnos: mañana y tarde.'}</p>
                  <div className="admin-hero-actions">
                    <button type="button" onClick={() => setModuloActivo('matriculas')}>
                      Gestionar matrículas <ArrowUpRight size={17} />
                    </button>
                    <button type="button" className="secondary" onClick={() => setModuloActivo('reportes')}>
                      Consultar reportes
                    </button>
                  </div>
                </div>
                <div className="admin-hero-emblem" aria-hidden="true"><GraduationCap size={70} strokeWidth={1.2} /></div>
              </section>
              <div className="admin-section-heading">
                <div><span>VISIÓN GENERAL</span><h2>Resumen académico</h2></div>
                <p>{periodos.find((p) => p.estado === 'Activo')?.nombre_periodo || 'Gestión de matrículas'}</p>
              </div>
              <div className="admin-metrics" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '30px' }}>
                <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '15px' }}><div style={{ padding: '15px', backgroundColor: '#eff6ff', borderRadius: '10px', color: '#3b82f6' }}><Users size={24} /></div><div><p style={{ margin: 0, color: '#64748b', fontSize: '13px' }}>Solicitudes recibidas</p><h2 style={{ margin: 0, color: '#0f172a' }}>{total}</h2></div></div>
                <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '15px' }}><div style={{ padding: '15px', backgroundColor: '#ecfdf5', borderRadius: '10px', color: '#10b981' }}><CheckCircle size={24} /></div><div><p style={{ margin: 0, color: '#64748b', fontSize: '13px' }}>Solicitudes aprobadas</p><h2 style={{ margin: 0, color: '#0f172a' }}>{aprobadasCount}</h2></div></div>
                <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '15px' }}><div style={{ padding: '15px', backgroundColor: '#fffbeb', borderRadius: '10px', color: '#f59e0b' }}><Clock size={24} /></div><div><p style={{ margin: 0, color: '#64748b', fontSize: '13px' }}>Pendientes / Proceso</p><h2 style={{ margin: 0, color: '#0f172a' }}>{procesoCount}</h2></div></div>
                <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '15px' }}><div style={{ padding: '15px', backgroundColor: '#fef2f2', borderRadius: '10px', color: '#ef4444' }}><AlertCircle size={24} /></div><div><p style={{ margin: 0, color: '#64748b', fontSize: '13px' }}>Observadas</p><h2 style={{ margin: 0, color: '#0f172a' }}>{observadasCount}</h2></div></div>
              </div>
              <div className="admin-charts" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div className="admin-chart-card" style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                  <h3 style={{ margin: '0 0 20px 0', fontSize: '16px' }}>Estado de las solicitudes</h3>
                  <p className="admin-chart-subtitle">Distribución de los trámites registrados</p>
                  <GraficoEstados data={pieData} total={total} altura={230} />
                </div>
                <div className="admin-chart-card" style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                  <h3 style={{ margin: '0 0 20px 0', fontSize: '16px' }}>Solicitudes por grado</h3>
                  <p className="admin-chart-subtitle">Solicitudes por nivel de secundaria</p>
                  {barData.some((item) => item.val > 0) ? (
                    <ResponsiveContainer width="100%" height={260}>
                      <BarChart data={barData} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                        <Tooltip cursor={{ fill: '#f4f7fc' }} />
                        <Bar dataKey="val" name="Solicitudes" fill="#2685f6" radius={[7, 7, 0, 0]} maxBarSize={54} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <p className="admin-empty-chart">Aún no hay solicitudes por grado.</p>}
                </div>
              </div>

              <section className="admin-recent" aria-label="Últimas solicitudes de matrícula">
                <div className="admin-recent-head">
                  <div className="admin-recent-heading">
                    <span className="admin-recent-icon"><ClipboardList size={21} /></span>
                    <div>
                      <h3>Últimas solicitudes</h3>
                      <p>Expedientes recientes registrados en el sistema.</p>
                    </div>
                  </div>
                  <button type="button" className="admin-recent-all" onClick={() => {
                    setFiltroEstado('todos');
                    setBusquedaMatriculas('');
                    setBusquedaGlobal('');
                    setModuloActivo('matriculas');
                  }}>
                    Ver todas <ChevronRight size={17} />
                  </button>
                </div>
                <div className="admin-recent-scroll">
                  <table className="admin-recent-table">
                    <thead><tr>
                      <th>N.º</th><th>Estudiante</th><th>Apoderado</th>
                      <th>Tipo</th><th>Grado / Sección</th><th>Fecha</th>
                      <th>Estado</th><th>Acciones</th>
                    </tr></thead>
                    <tbody>
                      {solicitudesRecientes.map(sol => (
                        <tr key={sol.id_solicitud}>
                          <td className="admin-recent-number">#{String(sol.id_solicitud).padStart(4, '0')}</td>
                          <td>
                            <span className="admin-recent-student">
                              <span className="admin-recent-avatar"><UserRound size={17} /></span>
                              <span><strong>{[sol.primer_nombre, sol.segundo_nombre, sol.apellido_paterno, sol.apellido_materno].filter(Boolean).join(' ') || 'Estudiante sin nombre'}</strong><small>DNI: {sol.numero_documento || 'No registrado'}</small></span>
                            </span>
                          </td>
                          <td>{[sol.nombres_apoderado, sol.apellidos_apoderado].filter(Boolean).join(' ') || 'Pendiente'}</td>
                          <td><span className="admin-recent-type">{{ nuevo_ingreso: 'Nuevo ingreso', continuidad: 'Continuidad', traslado: 'Traslado' }[sol.tipo_matricula] || sol.tipo_matricula || 'Sin especificar'}</span></td>
                          <td>{sol.grado_solicitado || sol.grado || 'Sin grado'}{sol.seccion ? ` · ${sol.seccion}` : ''}</td>
                          <td>{sol.fecha_solicitud ? new Date(sol.fecha_solicitud).toLocaleDateString('es-PE') : 'Sin fecha'}</td>
                          <td><span className={`admin-recent-state is-${sol.estado || 'pendiente'}`}>{(coloresEstado[sol.estado] || coloresEstado.pendiente).nombre}</span></td>
                          <td>
                            <button type="button" className="admin-recent-view" aria-label={`Ver expediente ${sol.id_solicitud}`} title="Ver expediente" onClick={() => {
                              setFiltroEstado('todos');
                              setBusquedaMatriculas(String(sol.id_solicitud));
                              setBusquedaGlobal('');
                              setModuloActivo('matriculas');
                            }}><FileSearch size={17} /></button>
                          </td>
                        </tr>
                      ))}
                      {!solicitudesRecientes.length && <tr><td colSpan={8} className="admin-recent-empty">{cargandoSolicitudes ? 'Cargando solicitudes...' : 'Todavía no hay solicitudes registradas.'}</td></tr>}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {moduloActivo === 'matriculas' && (
            <section className="slg-matriculas" aria-label="Gestión de matrículas">
              <div className="slg-mat-hero">
                <div className="slg-mat-hero-copy">
                  <span className="slg-mat-kicker"><span className="slg-mat-kicker-dot" /> GESTIÓN DE EXPEDIENTES</span>
                  <h1>Matrículas escolares</h1>
                  <p>Administra solicitudes, valida vínculos familiares y registra decisiones con trazabilidad.</p>
                  <div className="slg-mat-hero-tags">
                    <span><ShieldCheck size={15} /> Acceso autorizado</span>
                    <span><CalendarDays size={15} /> {periodos.find(p => p.estado === 'Activo')?.nombre_periodo || 'Sin periodo activo'}</span>
                  </div>
                </div>
                <div className="slg-mat-hero-art" aria-hidden="true"><GraduationCap size={91} strokeWidth={1.1} /></div>
              </div>

              <div className="slg-mat-stats" aria-label="Resumen de solicitudes">
                {[
                  { label: 'Solicitudes totales', val: total, icon: ClipboardList, variant: 'blue', caption: 'En el registro de matrículas' },
                  { label: 'Por atender', val: solicitudes.filter(s => s.estado === 'pendiente').length, icon: Clock, variant: 'amber', caption: 'Pendientes de revisión' },
                  { label: 'En revisión', val: solicitudes.filter(s => s.estado === 'en_revision').length, icon: FileSearch, variant: 'indigo', caption: 'Expedientes en evaluación' },
                  { label: 'Resueltas', val: aprobadasCount + rechazadasCount, icon: CheckCircle2, variant: 'green', caption: 'Aprobadas y rechazadas' }
                ].map(item => {
                  const Icon = item.icon;
                  return <div className="slg-mat-stat" key={item.label}>
                    <span className={`slg-mat-stat-icon is-${item.variant}`}><Icon size={21} strokeWidth={1.9} /></span>
                    <div className="slg-mat-stat-text"><span>{item.label}</span><strong>{item.val}</strong><small>{item.caption}</small></div>
                  </div>;
                })}
              </div>

              <div className="slg-mat-content">
                <div className="slg-mat-toolbar">
                  <div>
                    <span className="slg-mat-eyebrow">BANDEJA DE TRABAJO</span>
                    <h2>Solicitudes recibidas <span>{total}</span></h2>
                    <p>Expedientes enviados desde el portal de apoderados.</p>
                  </div>
                  <div className="slg-mat-tools">
                    <button type="button" className="slg-mat-btn slg-mat-btn-secondary" disabled={cargandoSolicitudes} onClick={cargarDatos}>
                      <RefreshCw size={17} className={cargandoSolicitudes ? 'slg-spinning' : ''} />
                      {cargandoSolicitudes ? 'Actualizando' : 'Actualizar'}
                    </button>
                    <button type="button" className="slg-mat-btn slg-mat-btn-primary" disabled={!solicitudes.length} onClick={exportarExcel}>
                      <Download size={17} /> Exportar Excel
                    </button>
                  </div>
                </div>

                {avisoTramite && <div role="status" className="slg-mat-alert is-success"><CheckCircle2 size={19} /><span>{avisoTramite}</span></div>}
                {errorSolicitudes && <div role="alert" className="slg-mat-alert is-error"><AlertTriangle size={19} /><div><strong>Hay una operación pendiente de resolver</strong><span>{errorSolicitudes}</span>{errorSolicitudes.includes('404') && <small>Comprueba que el backend esté reiniciado y que tenga las rutas /vinculo, /aprobar y /rechazar.</small>}</div></div>}

                <div className="slg-mat-controls">
                  <div className="slg-mat-tabs" role="group" aria-label="Filtrar por estado">
                    {[
                      ['todos', 'Todas', total],
                      ['pendiente', 'Pendientes', solicitudes.filter(s => s.estado === 'pendiente').length],
                      ['en_revision', 'En revisión', solicitudes.filter(s => s.estado === 'en_revision').length],
                      ['observada', 'Observadas', observadasCount],
                      ['aprobada', 'Aprobadas', aprobadasCount],
                      ['rechazada', 'Rechazadas', rechazadasCount]
                    ].map(([valor, etiqueta, cantidad]) => (
                      <button key={valor} type="button" className={`slg-mat-tab ${filtroEstado === valor ? 'is-active' : ''}`}
                        aria-pressed={filtroEstado === valor} onClick={() => setFiltroEstado(valor)}>
                        {etiqueta}<span>{cantidad}</span>
                      </button>
                    ))}
                  </div>
                  <label className="slg-mat-search"><Search size={17} /><input type="search" aria-label="Buscar una solicitud" placeholder="Buscar nombre, DNI o N.º" value={busquedaMatriculas} onChange={e => setBusquedaMatriculas(e.target.value)} /></label>
                </div>

                <div className="slg-mat-results"><span>{solicitudesFiltradas.length} de {solicitudes.length} expedientes</span><span><span className="slg-mat-dot" /> Información de Supabase</span></div>

                <div className="slg-mat-list" aria-live="polite">
                  {cargandoSolicitudes && !solicitudes.length ? (
                    <div className="slg-mat-empty"><RefreshCw size={27} className="slg-spinning" /><h3>Cargando solicitudes</h3><p>Consultando el registro de matrículas.</p></div>
                  ) : !solicitudesFiltradas.length ? (
                    <div className="slg-mat-empty"><FolderOpen size={34} /><h3>No se encontraron expedientes</h3><p>Prueba otra búsqueda o cambia el filtro de estado.</p><button type="button" onClick={() => { setFiltroEstado('todos'); setBusquedaMatriculas(''); setBusquedaGlobal(''); }}>Limpiar filtros</button></div>
                  ) : solicitudesFiltradas.map(sol => {
                    const estado = coloresEstado[sol.estado] || coloresEstado.pendiente;
                    const abierta = ['pendiente', 'en_revision', 'observada'].includes(sol.estado);
                    const nombreAlumno = [sol.primer_nombre, sol.segundo_nombre, sol.apellido_paterno, sol.apellido_materno].filter(Boolean).join(' ') || 'Estudiante sin nombre';
                    const nombreApo = [sol.nombres_apoderado, sol.apellidos_apoderado].filter(Boolean).join(' ') || 'Apoderado pendiente';
                    const docs = documentos.filter(d => Number(d.id_alumno) === Number(sol.id_alumno));
                    const inscritos = docs.filter(d => d.estado === 'Validado').length;
                    return <article className="slg-mat-case" key={sol.id_solicitud}>
                      <div className="slg-mat-case-top">
                        <div className="slg-mat-case-ident"><span className="slg-mat-number">#{String(sol.id_solicitud).padStart(4, '0')}</span><span className="slg-mat-separator" /><span className="slg-mat-type">{{ continuidad: 'Continuidad', nuevo_ingreso: 'Nuevo ingreso', traslado: 'Traslado' }[sol.tipo_matricula] || sol.tipo_matricula || 'Matrícula'}</span>{sol.fecha_solicitud && <span className="slg-mat-date"><CalendarDays size={13} />{new Date(sol.fecha_solicitud).toLocaleDateString('es-PE')}</span>}</div>
                        <span className={`slg-mat-status is-${sol.estado || 'pendiente'}`}><span />{estado.nombre}</span>
                      </div>
                      <div className="slg-mat-case-body">
                        <div className="slg-mat-person">
                          <div className="slg-mat-monogram"><UserRound size={24} /></div>
                          <div className="slg-mat-person-details"><small>ESTUDIANTE</small><h3>{nombreAlumno}</h3><p>DNI: {sol.numero_documento || 'Sin registro'}</p></div>
                        </div>
                        <div className="slg-mat-detail"><small>APODERADO</small><strong>{nombreApo}</strong><span className={`slg-mat-evidence ${sol.vinculo_verificado ? 'is-verified' : 'is-pending'}`}><ShieldCheck size={14} />{sol.vinculo_verificado ? 'Vínculo verificado' : 'Vínculo por verificar'}</span></div>
                        <div className="slg-mat-detail"><small>PERIODO / GRADO</small><strong>{sol.nombre_periodo || 'Periodo no definido'}</strong><span>{sol.grado_solicitado || sol.grado || 'Grado pendiente'}{sol.seccion ? ` · Sección ${sol.seccion}` : ''}{sol.turno ? ` · ${sol.turno}` : ''}</span></div>
                        <div className="slg-mat-detail slg-mat-docs"><small>DOCUMENTACIÓN</small><strong>{docs.length ? `${inscritos} de ${docs.length} validados` : 'Sin archivos registrados'}</strong><span>{docs.length ? 'Consulta el módulo Documentos' : 'Falta cargar evidencia'}</span></div>
                      </div>
                      {sol.observacion && <div className="slg-mat-note"><AlertCircle size={16} /><div><strong>Observación del expediente</strong><p>{sol.observacion}</p></div></div>}
                      <div className="slg-mat-case-footer">
                        <div className="slg-mat-case-footer-text"><Info size={16} />{abierta ? 'Requiere validación del personal autorizado' : 'Trámite finalizado y registrado'}</div>
                        <div className="slg-mat-actions">
                          {abierta ? <>
                            {sol.estado !== 'en_revision' && <button type="button" className="slg-mat-action is-neutral" disabled={procesandoTramite} onClick={() => ejecutarTramite('revisar', sol)}><Clock size={15} /> Marcar en revisión</button>}
                            {!sol.vinculo_verificado && <button type="button" className="slg-mat-action is-amber" disabled={procesandoTramite} onClick={() => abrirTramite('verificar', sol)}><Link2 size={15} /> Verificar vínculo</button>}
                            <button type="button" className="slg-mat-action is-neutral" disabled={procesandoTramite} onClick={() => abrirTramite('observar', sol)}><AlertCircle size={15} /> Observar</button>
                            <button type="button" className="slg-mat-action is-danger" disabled={procesandoTramite} onClick={() => abrirTramite('rechazar', sol)}><Ban size={15} /> Rechazar</button>
                            <button type="button" className="slg-mat-action is-approve" disabled={procesandoTramite || !sol.vinculo_verificado} title={!sol.vinculo_verificado ? 'Primero verifica el vínculo' : 'Aprobar matrícula'} onClick={() => abrirTramite('aprobar', sol)}><Check size={15} /> Aprobar <ChevronRight size={15} /></button>
                          </> : <span className="slg-mat-finished"><CheckCircle2 size={16} /> Sin acciones pendientes</span>}
                        </div>
                      </div>
                    </article>;
                  })}
                </div>
                <div className="slg-mat-bottom"><ShieldCheck size={16} /><p>Los cambios se registran con el usuario autenticado. La verificación documental requiere comprobar el expediente original antes de confirmar.</p></div>
              </div>
            </section>
          )}

          {moduloActivo === 'estudiantes' && (
            <PanelEstudiantes
              estudiantes={estudiantes}
              solicitudes={solicitudes}
              grados={grados}
              periodos={periodos}
              busquedaGlobal={busquedaGlobal}
              onActualizar={() => { cargarEstudiantes(); cargarSolicitudes(); }}
              cargando={cargandoEstudiantes}
              error={errorEstudiantes}
            />
          )}

          {moduloActivo === 'apoderados' && (
            <PanelApoderados
              apoderados={apoderados}
              onActualizar={cargarApoderados}
              cargando={cargandoApoderados}
              error={errorApoderados}
              busquedaGlobal={busquedaGlobal}
            />
          )}

          {moduloActivo === 'documentos' && (
            <section className="slg-docs" aria-label="Documentos y requisitos">
              <style>{ESTILOS_DOCUMENTOS}</style>
              <header className="slg-docs-hero">
                <div>
                  <span className="slg-docs-overline"><ShieldCheck size={15} /> EXPEDIENTES INSTITUCIONALES</span>
                  <h1>Documentos y requisitos</h1>
                  <p>Consulta los archivos enviados por los apoderados, revisa su evidencia y registra las observaciones o validaciones del personal autorizado.</p>
                </div>
                <div className="slg-docs-hero-mark"><FolderOpen size={27} /></div>
              </header>

              <div className="slg-docs-stats">
                {[
                  { etiqueta: 'Documentos registrados', numero: documentos.length, icono: Files, clase: '' },
                  { etiqueta: 'Validados con archivo', numero: documentosValidados, icono: CheckCircle, clase: 'is-good' },
                  { etiqueta: 'Observados', numero: documentosObservados, icono: AlertTriangle, clase: 'is-bad' },
                  { etiqueta: 'Sin archivo adjunto', numero: documentosSinArchivo, icono: AlertCircle, clase: 'is-warn' }
                ].map(item => <div className="slg-docs-stat" key={item.etiqueta}>
                  <div className={`slg-docs-stat-icon ${item.clase}`}><item.icono size={21} /></div>
                  <div><span>{item.etiqueta}</span><strong>{item.numero}</strong></div>
                </div>)}
              </div>

              <div className="slg-docs-board">
                <div className="slg-docs-board-head">
                  <div><h2>Bandeja de documentación</h2><p>La validación documental requiere revisar la evidencia, no solamente seleccionar un estado.</p></div>
                  <button className="slg-docs-refresh" type="button" onClick={cargarDocumentos} disabled={cargandoDocumentos}>
                    <RefreshCw size={16} /> {cargandoDocumentos ? 'Actualizando...' : 'Actualizar'}
                  </button>
                </div>
                {avisoDocumentos && <div className="slg-docs-feedback is-ok" role="status"><CheckCircle size={17} />{avisoDocumentos}</div>}
                {errorDocumentos && <div className="slg-docs-feedback" role="alert"><AlertCircle size={17} />{errorDocumentos}</div>}
                <div className="slg-docs-filters">
                  <input aria-label="Buscar documentos" value={busquedaDocumentos} onChange={e => setBusquedaDocumentos(e.target.value)} placeholder="Buscar estudiante, DNI, documento o archivo..." />
                  <select aria-label="Filtrar estado documental" value={filtroDocumentos} onChange={e => setFiltroDocumentos(e.target.value)}>
                    <option value="todos">Todos los estados</option>
                    <option value="Pendiente">Pendientes</option>
                    <option value="Validado">Validados</option>
                    <option value="Observado">Observados</option>
                    <option value="sin_archivo">Sin evidencia</option>
                  </select>
                </div>
                <div className="slg-docs-count">{cargandoDocumentos ? 'Consultando documentos...' : `${documentosFiltrados.length} de ${documentos.length} documentos`}</div>
                <div className="slg-docs-grid">
                  {!cargandoDocumentos && documentosFiltrados.length === 0 ? (
                    <div className="slg-docs-empty"><FolderOpen size={37} /><h3>No hay documentos que mostrar</h3><p>Los archivos aparecerán cuando los apoderados los adjunten a sus solicitudes.</p></div>
                  ) : documentosFiltrados.map(doc => {
                    const estado = estadoVisibleDocumento(doc);
                    return <article className="slg-docs-item" key={doc.id_documento}>
                      <div className="slg-docs-item-top">
                        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', minWidth: 0 }}>
                          <span className="slg-docs-item-icon"><FileText size={22} /></span>
                          <div style={{ minWidth: 0 }}>
                            <div className="slg-docs-item-name">{doc.tipo_documento || 'Documento'}</div>
                            <div className="slg-docs-item-student">{[doc.primer_nombre, doc.apellido_paterno].filter(Boolean).join(' ') || 'Estudiante sin nombre'} · DNI {doc.numero_documento || 'No registrado'}</div>
                          </div>
                        </div>
                        <span className={`slg-docs-tag ${estado.clase}`}>{estado.etiqueta}</span>
                      </div>
                      <div className="slg-docs-item-info"><FolderOpen size={15} />{doc.tiene_archivo ? (doc.archivo_nombre || 'Archivo adjunto') : 'No hay un archivo registrado para este documento'}</div>
                      {doc.observacion && <div className="slg-docs-item-note">Observación: {doc.observacion}</div>}
                      <div className="slg-docs-item-actions"><small>Registro #{String(doc.id_documento).padStart(4, '0')}</small>
                        <button className="slg-docs-review" type="button" onClick={() => abrirRevisionDocumento(doc)}><FileSearch size={16} /> Revisar expediente</button>
                      </div>
                    </article>;
                  })}
                </div>
              </div>
              <p style={{ color: '#7c8da4', fontSize: 12, marginTop: 14, lineHeight: 1.6 }}>Los registros antiguos sin archivo no se consideran evidencia verificada, aunque su estado anterior figure como «Validado». La autenticidad y representación familiar deben comprobarse por Secretaría.</p>
            </section>
          )}

          {moduloActivo === 'grados' && esAdmin && (
            <section className="slg-aulas" aria-label="Grados, secciones y turnos">
              <style>{ESTILOS_AULAS}</style>
              <div className="slg-aulas-hero">
                <div>
                  <span className="slg-aulas-kicker"><Building2 size={15} /> ORGANIZACIÓN ACADÉMICA</span>
                  <h1>Grados, secciones y turnos</h1>
                  <p>Organiza las aulas de secundaria de varones, define el turno de cada sección y consulta su capacidad disponible.</p>
                </div>
                <div className="slg-aulas-hero-badge"><ShieldCheck size={18} /> Gestión institucional</div>
              </div>

              <div className="slg-aulas-stats">
                {[
                  { titulo: 'Secciones registradas', valor: gradosVista.length, icono: Layers, clase: '' },
                  { titulo: 'Turno mañana', valor: aulasManana, icono: Sun, clase: 'is-sun' },
                  { titulo: 'Turno tarde', valor: aulasTarde, icono: Moon, clase: 'is-moon' },
                  { titulo: 'Sin turno definido', valor: aulasSinTurno, icono: AlertTriangle, clase: 'is-pending' }
                ].map(indicador => {
                  const Icono = indicador.icono;
                  return <div className="slg-aulas-stat" key={indicador.titulo}>
                    <span className={`slg-aulas-stat-icon ${indicador.clase}`}><Icono size={22} /></span>
                    <div><small>{indicador.titulo}</small><strong>{indicador.valor}</strong></div>
                  </div>;
                })}
              </div>

              {avisoGrado && <div className="slg-aulas-alert is-success" role="status"><CheckCircle2 size={18} />{avisoGrado}</div>}
              {errorGrado && !mostrarModalGrado && <div className="slg-aulas-alert" role="alert"><AlertCircle size={18} />{errorGrado}</div>}

              <div className="slg-aulas-board">
                <div className="slg-aulas-board-header">
                  <div>
                    <span className="slg-aulas-overline">DIRECTORIO DE AULAS</span>
                    <h2>Secciones configuradas</h2>
                    <p>La asignación de turno se mantiene editable solo cuando no existen vínculos que puedan verse afectados.</p>
                  </div>
                  {esAdmin && <button type="button" className="slg-aulas-cta" onClick={abrirNuevaSeccion} disabled={!permiteCrearAulas || cargandoGradosPeriodo} title={!permiteCrearAulas ? 'Las nuevas secciones son institucionales: créalas desde el periodo activo.' : 'Registrar nueva sección'}><Plus size={17} /> Nueva sección</button>}
                </div>

                <div className="slg-aulas-periodo">
                  <div>
                    <strong>Periodo académico</strong>
                    <span>Consulta las secciones sin alterar las matrículas de otro año.</span>
                  </div>
                  <select
                    aria-label="Seleccionar periodo para consultar secciones"
                    value={periodoGrados}
                    disabled={cargandoGradosPeriodo}
                    onChange={async (e) => {
                      const id = e.target.value;
                      setPeriodoGrados(id);
                      setAvisoGrado('');
                      setErrorGrado('');
                      await cargarGradosDePeriodo(id);
                    }}
                  >
                    <option value="">Periodo activo (vista habitual)</option>
                    {periodos.map(p => (
                      <option key={p.id_periodo} value={String(p.id_periodo)}>
                        {p.nombre_periodo}{p.estado === 'Activo' ? ' — Activo' : ' — Cerrado'}
                      </option>
                    ))}
                  </select>
                </div>

                {periodoGrados && periodoAulasSeleccionado?.estado !== 'Activo' && (
                  <div className="slg-aulas-periodo-aviso">
                    <Info size={16} /> Periodo de planificación: puedes editar turno y capacidad de las secciones existentes. Grado y letra son compartidos con los demás años; para crear secciones nuevas, vuelve al periodo activo.
                  </div>
                )}

                <div className="slg-aulas-filters">
                  <label className="slg-aulas-search">
                    <Search size={17} />
                    <input aria-label="Buscar grado o sección" placeholder="Buscar por grado o sección..." type="search" value={busquedaGrados} onChange={e => setBusquedaGrados(e.target.value)} />
                  </label>
                  <select aria-label="Filtrar por grado" value={filtroGrado} onChange={e => setFiltroGrado(e.target.value)}>
                    <option value="todos">Todos los grados</option>
                    {['1° Sec', '2° Sec', '3° Sec', '4° Sec', '5° Sec'].map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                  <select aria-label="Filtrar por turno" value={filtroTurno} onChange={e => setFiltroTurno(e.target.value)}>
                    <option value="todos">Todos los turnos</option>
                    <option value="Mañana">Mañana</option>
                    <option value="Tarde">Tarde</option>
                    <option value="pendiente">Sin definir</option>
                  </select>
                  <button type="button" className="slg-aulas-edit" onClick={() => periodoGrados ? cargarGradosDePeriodo(periodoGrados) : cargarGrados()} disabled={cargandoGradosPeriodo} title="Actualizar secciones"><RefreshCw size={17} /> Actualizar</button>
                </div>

                <div className="slg-aulas-summary"><span>{cargandoGradosPeriodo ? 'Consultando secciones...' : `Mostrando ${aulasVisibles.length} de ${gradosVista.length} secciones`}</span><span>{periodoGrados ? (periodoAulasSeleccionado?.nombre_periodo || 'Periodo seleccionado') : 'Periodo activo'} · Datos de Supabase</span></div>

                <div className="slg-aulas-cards">
                  {aulasVisibles.length ? aulasVisibles.map(aula => {
                    const ocupados = Math.max(0, Number(aula.matriculados) || 0);
                    const capacidad = Math.max(0, Number(aula.capacidad) || 0);
                    const disponibles = Math.max(0, capacidad - ocupados);
                    const porcentaje = capacidad > 0 ? Math.min(100, (ocupados / capacidad) * 100) : 0;
                    const llena = capacidad > 0 && ocupados >= capacidad;
                    return <article className="slg-aulas-card" key={aula.id_aula}>
                      <div className="slg-aulas-card-top">
                        <div><small className="slg-aulas-card-overline">SECCIÓN #{String(aula.id_aula).padStart(3, '0')}</small><h3>{aula.grado} · {aula.seccion}</h3></div>
                        <span className={`slg-aulas-shift ${aula.turno === 'Mañana' ? 'is-morning' : aula.turno === 'Tarde' ? 'is-afternoon' : 'is-undefined'}`}>
                          {aula.turno === 'Mañana' ? <Sun size={13} /> : aula.turno === 'Tarde' ? <Moon size={13} /> : <Clock size={13} />}
                          {aula.turno || 'Por definir'}
                        </span>
                      </div>
                      <div className="slg-aulas-card-center">
                        <div><small>VACANTES DISPONIBLES</small><strong>{disponibles}</strong></div>
                        <div style={{ textAlign: 'right' }}><small>CAPACIDAD</small><strong>{capacidad}</strong></div>
                      </div>
                      <div className="slg-aulas-progress" role="progressbar" aria-label={`Ocupación de ${aula.grado} ${aula.seccion}`} aria-valuenow={Math.round(porcentaje)} aria-valuemin={0} aria-valuemax={100}>
                        <span className={llena ? 'is-full' : porcentaje >= 80 ? 'is-warning' : ''} style={{ width: `${porcentaje}%` }} />
                      </div>
                      <div className="slg-aulas-occupancy"><span>{ocupados} estudiantes contabilizados</span><span>{porcentaje.toFixed(0)}% ocupada</span></div>
                      <div className="slg-aulas-card-bottom">
                        <small>{!aula.turno ? 'Turno pendiente de configurar' : llena ? 'Capacidad completa' : 'Sección registrada'}</small>
                        {esAdmin && <button type="button" className="slg-aulas-edit" onClick={() => abrirEditarSeccion(aula)} disabled={!permiteEditarAulas || cargandoGradosPeriodo} title={!permiteEditarAulas ? 'No se pudo validar la configuración del periodo seleccionado.' : 'Editar turno y capacidad del periodo seleccionado'}><Pencil size={14} /> Editar</button>}
                      </div>
                    </article>;
                  }) : <div className="slg-aulas-empty"><FolderOpen size={32} /><h3>Sin secciones para estos filtros</h3><p>Modifica los filtros o registra una nueva sección.</p></div>}
                </div>
              </div>
              <div className="slg-aulas-note"><Info size={18} /><span>La ocupación y las vacantes se calculan con las matrículas aprobadas del periodo seleccionado. Configura los turnos antes de habilitar un nuevo año escolar.</span></div>
            </section>
          )}

          {moduloActivo === 'periodos' && esAdmin && (
            <section className="slg-periodos" aria-label="Gestión de periodos académicos">
              <div className="slg-periodos-hero">
                <div>
                  <span className="slg-periodos-kicker"><CalendarDays size={15} /> ORGANIZACIÓN ACADÉMICA</span>
                  <h1>Periodos académicos</h1>
                  <p>Administra el calendario lectivo del colegio y consulta las solicitudes asociadas a cada año escolar.</p>
                </div>
                <div className="slg-periodos-hero-icon" aria-hidden="true"><CalendarDays size={48} strokeWidth={1.3} /></div>
              </div>

              <div className="slg-periodos-metricas">
                <div className="slg-periodos-metrica">
                  <div className="slg-periodos-metrica-icon"><CalendarDays size={22} /></div>
                  <div><small>Periodos registrados</small><strong>{periodos.length}</strong></div>
                </div>
                <div className="slg-periodos-metrica">
                  <div className="slg-periodos-metrica-icon is-green"><CheckCircle2 size={22} /></div>
                  <div><small>Periodos activos</small><strong>{periodos.filter(p => p.estado === 'Activo').length}</strong></div>
                </div>
                <div className="slg-periodos-metrica">
                  <div className="slg-periodos-metrica-icon is-amber"><LockKeyhole size={22} /></div>
                  <div><small>Periodos cerrados</small><strong>{periodos.filter(p => p.estado !== 'Activo').length}</strong></div>
                </div>
              </div>

              <div className="slg-periodos-nota"><ShieldCheck size={19} />
                <div><strong>Protección de matrículas y vacantes</strong><span>Los turnos, capacidades y vacantes se organizan por año escolar. Antes de activar otro periodo, el servidor valida las secciones habilitadas y las solicitudes pendientes.</span></div>
              </div>

              <div className="slg-periodos-board">
                <div className="slg-periodos-board-head">
                  <div><span className="slg-periodos-eyebrow">CALENDARIO LECTIVO</span><h2>Periodos configurados</h2><p>Consulta las fechas y administra su estado institucional.</p></div>
                  <div className="slg-periodos-buttons">
                    <button type="button" className="slg-periodos-btn-light" onClick={cargarPeriodos} disabled={cargandoPeriodos}><RefreshCw size={16} /> {cargandoPeriodos ? 'Actualizando...' : 'Actualizar'}</button>
                    <button type="button" className="slg-periodos-btn-primary" onClick={() => { setErrorPeriodo(''); setMostrarModalPeriodo(true); }}><Plus size={17} /> Nuevo periodo</button>
                  </div>
                </div>

                {errorPeriodo && <div className="slg-periodos-alert" role="alert"><AlertCircle size={17} />{errorPeriodo}</div>}
                {avisoPeriodo && <div className="slg-periodos-alert is-success" role="status"><CheckCircle2 size={17} />{avisoPeriodo}</div>}

                <div className="slg-periodos-results"><span>Mostrando {periodosFiltrados.length} de {periodos.length} periodos</span><span>Información consultada en Supabase</span></div>
                <div className="slg-periodos-cards">
                  {periodosFiltrados.length ? periodosFiltrados.map(per => {
                    const esActivo = per.estado === 'Activo';
                    const asociadas = solicitudes.filter(s =>
                      Number(s.id_periodo) === Number(per.id_periodo) ||
                      (!s.id_periodo && s.nombre_periodo === per.nombre_periodo)
                    );
                    const aprobadas = asociadas.filter(s => s.estado === 'aprobada').length;
                    const periodoActivo = periodos.find(p => p.estado === 'Activo');
                    const bloqueado = !esActivo && Boolean(periodoActivo) &&
                      solicitudes.some(s =>
                        Number(s.id_periodo) === Number(periodoActivo.id_periodo) &&
                        ['pendiente', 'en_revision', 'observada'].includes(s.estado)
                      );
                    return (
                      <article className={`slg-periodos-card ${esActivo ? 'is-active' : ''}`} key={per.id_periodo}>
                        <div className="slg-periodos-card-top">
                          <span className="slg-periodos-card-label">PERIODO #{String(per.id_periodo).padStart(3, '0')}</span>
                          <span className={`slg-periodos-badge ${esActivo ? 'is-active' : ''}`}>{esActivo ? <CheckCircle2 size={14} /> : <LockKeyhole size={13} />} {esActivo ? 'Periodo activo' : (per.estado || 'Cerrado')}</span>
                        </div>
                        <h3>{per.nombre_periodo}</h3>
                        <div className="slg-periodos-fechas">
                          <div><span><CalendarDays size={14} /> Fecha de inicio</span><strong>{mostrarFechaPeriodo(per.fecha_inicio)}</strong></div>
                          <div><span><CalendarDays size={14} /> Fecha de cierre</span><strong>{mostrarFechaPeriodo(per.fecha_fin)}</strong></div>
                        </div>
                        <div className="slg-periodos-card-resumen"><ClipboardCheck size={17} /> <span>Solicitudes aprobadas</span><strong>{errorSolicitudes ? '—' : aprobadas}</strong></div>
                        <div className="slg-periodos-card-footer">
                          {esActivo ? (
                            <span className="slg-periodos-vigente"><CheckCircle2 size={16} /> Vigente en el sistema</span>
                          ) : (
                            <button
                              type="button"
                              className="slg-periodos-activar"
                              disabled={bloqueado || activandoPeriodo !== null}
                              title={bloqueado ? 'Hay solicitudes pendientes de resolución en el año activo.' : 'El servidor comprobará turnos, capacidades y matrículas antes de activar.'}
                              onClick={() => activarPeriodoEscolar(per.id_periodo)}
                            >
                              {bloqueado ? <><LockKeyhole size={15} /> Solicitudes pendientes</> :
                                activandoPeriodo === per.id_periodo ? 'Activando...' : <><ArrowUpRight size={15} /> Establecer como activo</>}
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  }) : <div className="slg-periodos-empty"><Calendar size={28} /><strong>No hay periodos para mostrar</strong><p>Cambia la búsqueda o registra un nuevo periodo.</p></div>}
                </div>
              </div>
            </section>
          )}

          {moduloActivo === 'usuarios' && esAdmin && (
            <GestionUsuariosAdmin
              busquedaGlobal={busquedaGlobal}
              onNuevoUsuario={() => setMostrarModalUsuario(true)}
              refreshKey={versionUsuarios}
            />
          )}

          {/* AUDITORÍA: REGISTROS REALES DE historial_solicitud */}
          {moduloActivo === 'auditoria' && esAdmin && (
            <section className="slg-ops" aria-label="Auditoría de matrículas">
              <header className="slg-ops-hero">
                <div><small>CONTROL Y TRAZABILIDAD</small><h1>Auditoría de matrículas</h1>
                  <p>Consulta quién registró o modificó un expediente, su estado y la fecha de cada movimiento.</p>
                </div><div className="slg-ops-hero-mark"><Activity size={30} /></div>
              </header>
              <div className="slg-ops-metrics">
                <div className="slg-ops-metric"><ClipboardList size={26} /><div><small>Movimientos consultados</small><strong>{eventosAuditoria.length}</strong></div></div>
                <div className="slg-ops-metric"><Users size={26} /><div><small>Responsables registrados</small><strong>{new Set(eventosAuditoria.map(e => e.responsable).filter(Boolean)).size}</strong></div></div>
                <div className="slg-ops-metric"><FileCheck2 size={26} /><div><small>Solicitudes involucradas</small><strong>{new Set(eventosAuditoria.map(e => e.id_solicitud)).size}</strong></div></div>
              </div>
              <div className="slg-ops-board">
                <div className="slg-ops-board-head">
                  <div><h2>Historial de operaciones</h2><p>Los registros proceden del servidor y se muestran del más reciente al más antiguo.</p></div>
                  <button type="button" className="slg-ops-button" disabled={cargandoAuditoria} onClick={cargarAuditoria}>
                    <RefreshCw size={16} />{cargandoAuditoria ? 'Actualizando...' : 'Actualizar'}
                  </button>
                </div>
                <div className="slg-ops-toolbar">
                  <input aria-label="Buscar movimiento de auditoría" value={busquedaAuditoria}
                    placeholder="Buscar expediente, responsable o cambio de estado..."
                    onChange={e => { setBusquedaAuditoria(e.target.value); setPaginaAuditoria(1); }} />
                </div>
                {errorAuditoria && <div className="slg-ops-alert" role="alert">{errorAuditoria}</div>}
                {cargandoAuditoria && !eventosAuditoria.length ? <div className="slg-ops-empty">Cargando movimientos...</div>
                  : !auditoriaFiltrada.length ? (
                    <div className="slg-ops-empty"><FileSearch size={29} />{errorAuditoria ? 'No se pudo cargar el historial.' : 'No se encontraron movimientos con los filtros actuales.'}</div>
                  ) : <div className="slg-ops-table-wrap">
                    <table className="slg-ops-table">
                      <thead><tr><th>FECHA Y HORA</th><th>RESPONSABLE</th><th>EXPEDIENTE</th><th>CAMBIO REGISTRADO</th><th>OBSERVACIÓN</th></tr></thead>
                      <tbody>{auditoriaVisible.map(evento => {
                        const estado = coloresEstado[evento.estado_nuevo] || {};
                        return <tr key={evento.id_historial}>
                          <td>{mostrarFechaAuditoria(evento.fecha_cambio)}<small>Evento #{evento.id_historial}</small></td>
                          <td><strong>{evento.responsable || 'Usuario no disponible'}</strong><small>{evento.rol || 'Sin rol'}</small></td>
                          <td><strong>#{String(evento.id_solicitud).padStart(4, '0')}</strong></td>
                          <td><span className={`slg-ops-pill ${evento.estado_nuevo === 'aprobada' ? 'green' : evento.estado_nuevo === 'rechazada' ? 'red' : evento.estado_nuevo === 'observada' ? 'orange' : ''}`}>{estado.nombre || evento.estado_nuevo || 'Sin estado'}</span>
                            <small>{evento.estado_anterior ? `Antes: ${coloresEstado[evento.estado_anterior]?.nombre || evento.estado_anterior}` : 'Registro inicial'}</small></td>
                          <td>{evento.observacion || 'Sin observación'}</td>
                        </tr>;
                      })}</tbody>
                    </table>
                  </div>}
                <footer className="slg-ops-footer">
                  <span>{auditoriaFiltrada.length} movimiento(s) encontrados · Página {paginaActualAuditoria} de {totalPaginasAuditoria}</span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="slg-ops-button" type="button" disabled={paginaActualAuditoria <= 1} onClick={() => setPaginaAuditoria(p => Math.max(1, p - 1))}>Anterior</button>
                    <button className="slg-ops-button" type="button" disabled={paginaActualAuditoria >= totalPaginasAuditoria} onClick={() => setPaginaAuditoria(p => Math.min(totalPaginasAuditoria, p + 1))}>Siguiente</button>
                  </div>
                </footer>
              </div>
              <p className="slg-ops-footnote" style={{ margin: 0 }}>Alcance actual: cambios de estado y verificaciones registrados en el historial de matrícula. Los inicios de sesión, modificaciones de usuarios y revisiones documentales todavía no forman parte de este historial.</p>
            </section>
          )}

          {/* NOTIFICACIONES CALCULADAS DE LOS EXPEDIENTES, SIN INVENTAR ALERTAS */}
          {moduloActivo === 'notificaciones' && (
            <section className="slg-ops" aria-label="Notificaciones operativas">
              <header className="slg-ops-hero"><div><small>CENTRO DE ATENCIÓN</small>
                <h1>Notificaciones</h1><p>Alertas operativas derivadas de solicitudes y documentos reales del sistema.</p>
              </div><div className="slg-ops-hero-mark"><Bell size={30} /></div></header>
              <div className="slg-ops-metrics">
                <div className="slg-ops-metric"><Bell size={25} /><div><small>Alertas actuales</small><strong>{avisosActivos.length}</strong></div></div>
                <div className="slg-ops-metric"><ClipboardList size={25} /><div><small>Solicitudes por atender</small><strong>{solicitudesAviso.length}</strong></div></div>
                <div className="slg-ops-metric"><FolderOpen size={25} /><div><small>Documentos por atender</small><strong>{documentosAviso.length}</strong></div></div>
              </div>
              <div className="slg-ops-board">
                <div className="slg-ops-board-head"><div><h2>Bandeja de avisos</h2><p>Las alertas desaparecen cuando se resuelve su situación en el módulo correspondiente.</p></div>
                  <button className="slg-ops-button" type="button" onClick={() => { cargarSolicitudes(); cargarDocumentos(); }}><RefreshCw size={16} />Actualizar</button>
                </div>
                <div className="slg-ops-toolbar"><select aria-label="Filtrar notificaciones" value={filtroAvisos} onChange={e => setFiltroAvisos(e.target.value)}>
                  <option value="todos">Todos los avisos</option><option value="matriculas">Matrículas</option><option value="documentos">Documentos</option>
                </select></div>
                {(errorSolicitudes || errorDocumentos) && <div className="slg-ops-alert" role="alert">No se pudo actualizar toda la información. Revisa la conexión antes de confiar en los contadores.</div>}
                <div className="slg-ops-notes">
                  {avisosVisibles.length ? avisosVisibles.slice(0, 100).map(aviso =>
                    <article className="slg-ops-note" key={aviso.clave}>
                      {aviso.tipo === 'matriculas' ? <ClipboardList size={22} /> : <FileText size={22} />}
                      <div className="slg-ops-note-main"><strong>{aviso.titulo}</strong><p>{aviso.detalle}</p></div>
                      <button className="slg-ops-button" type="button" onClick={() => setModuloActivo(aviso.seccion)}>Revisar <ChevronRight size={14} /></button>
                    </article>
                  ) : <div className="slg-ops-empty"><CheckCircle2 size={30} />No hay avisos para este filtro.</div>}
                </div>
              </div>
              <p className="slg-ops-footnote" style={{ margin: 0 }}>Esta es una bandeja de alertas calculada al consultar los datos; no envía correos ni notificaciones en tiempo real.</p>
            </section>
          )}

          {/* CONFIGURACIÓN: RESUMEN DE DATOS REALES Y ACCESOS A MÓDULOS */}
          {moduloActivo === 'configuracion' && esAdmin && (
            <section className="slg-ops" aria-label="Configuración institucional">
              <header className="slg-ops-hero"><div><small>ADMINISTRACIÓN INSTITUCIONAL</small>
                <h1>Configuración del sistema</h1><p>Resumen de parámetros académicos y accesos a las opciones administrativas.</p>
              </div><div className="slg-ops-hero-mark"><Settings size={30} /></div></header>
              <div className="slg-ops-board">
                <div className="slg-ops-board-head"><div><h2>Parámetros del colegio</h2><p>Consulta de la configuración vigente. Las modificaciones se realizan en los módulos autorizados.</p></div></div>
                <div className="slg-ops-config">
                  <article><h3>Institución educativa</h3><dl>
                    <dt>Nombre</dt><dd>San Luis Gonzaga de Ica</dd>
                    <dt>Modalidad</dt><dd>Secundaria de varones</dd>
                    <dt>Turnos contemplados</dt><dd>Mañana y tarde</dd>
                    <dt>Límite configurado en formularios</dt><dd>30 por sección</dd>
                  </dl></article>
                  <article><h3>Organización académica</h3><dl>
                    <dt>Periodo activo</dt><dd>{periodoVigente?.nombre_periodo || 'Sin periodo activo'}</dd>
                    <dt>Periodos registrados</dt><dd>{periodos.length}</dd>
                    <dt>Secciones registradas</dt><dd>{grados.length}</dd>
                    <dt>Secciones sin turno</dt><dd>{aulasSinTurno}</dd>
                  </dl></article>
                  <article><h3>Seguridad y acceso</h3><dl>
                    <dt>Usuario actual</dt><dd>{usuarioActual.nombres || 'Administrador'}</dd>
                    <dt>Rol</dt><dd>{usuarioActual.rol || 'Sin especificar'}</dd>
                    <dt>Autenticación</dt><dd>JWT</dd>
                    <dt>Usuarios registrados</dt><dd>{usuarios.length}</dd>
                  </dl></article>
                  <article><h3>Gestión directa</h3><div style={{ display: 'flex', gap: 9, flexWrap: 'wrap' }}>
                    <button className="slg-ops-button" type="button" onClick={() => setModuloActivo('periodos')}><Calendar size={16} />Periodos</button>
                    <button className="slg-ops-button" type="button" onClick={() => setModuloActivo('grados')}><Layers size={16} />Secciones y turnos</button>
                    <button className="slg-ops-button" type="button" onClick={() => setModuloActivo('usuarios')}><Shield size={16} />Usuarios</button>
                  </div></article>
                </div>
                <p className="slg-ops-footnote">Los turnos y cupos todavía requieren completar la integración por año escolar. Esta pantalla es de consulta: no modifica datos ni sustituye los controles del backend.</p>
              </div>
            </section>
          )}

          {moduloActivo === 'reportes' && (
            <section id="seccion-reporte" className="slg-report ocultar-sombra" aria-label="Centro de reportes y estadísticas">
              <div className="solo-impresion slg-report-print-title" style={{ display: 'none' }}>
                <h1>I.E. Emblemática San Luis Gonzaga de Ica</h1>
                <p>Reporte estadístico de matrículas · {new Date().toLocaleDateString('es-PE')} · Responsable: {usuarioActual.nombres || 'Personal autorizado'}</p>
              </div>

              <header className="slg-report-hero no-print">
                <div className="slg-report-hero-content">
                  <span className="slg-report-overline"><BarChart2 size={14} /> INFORMACIÓN INSTITUCIONAL</span>
                  <h1>Reportes y estadísticas</h1>
                  <p>Consulta el estado de las solicitudes y la ocupación de aulas a partir de los registros del sistema.</p>
                </div>
                <div className="slg-report-actions">
                  <button type="button" className="slg-report-action is-light" onClick={cargarDatos}>
                    <RefreshCw size={16} /> Actualizar
                  </button>
                  <button type="button" className="slg-report-action is-light" onClick={exportarExcel}>
                    <Download size={16} /> Exportar Excel
                  </button>
                  <button type="button" className="slg-report-action is-gold" onClick={() => window.print()}>
                    <Printer size={16} /> Imprimir / PDF
                  </button>
                </div>
              </header>

              <div className="slg-report-scope" role="note">
                <Info size={18} />
                <span>
                  <strong>Alcance de los datos:</strong> las solicitudes se contabilizan entre todos los periodos registrados.
                  La ocupación y las vacantes utilizan el contador actual de las aulas, todavía no separado por año escolar.
                  Periodo vigente: <b>{periodoVigente?.nombre_periodo || 'Sin definir'}</b>.
                </span>
              </div>

              <div className="slg-report-kpis">
                {[
                  { titulo: 'Ocupación de aulas', valor: `${tasaOcupacion}%`, detalle: `${totalOcupadas} de ${totalVacantes} plazas`, icono: Layers, tipo: 'blue' },
                  { titulo: 'Vacantes disponibles', valor: vacantesDisponibles, detalle: 'Contador actual de aulas', icono: GraduationCap, tipo: 'green' },
                  { titulo: 'Solicitudes aprobadas', valor: aprobadasCount, detalle: `De ${total} solicitudes recibidas`, icono: CheckCircle2, tipo: 'blue' },
                  { titulo: 'Solicitudes observadas', valor: observadasCount, detalle: 'Requieren atención', icono: AlertTriangle, tipo: 'amber' }
                ].map(dato => {
                  const Icono = dato.icono;
                  return (
                    <article className={`slg-report-kpi is-${dato.tipo}`} key={dato.titulo}>
                      <div className="slg-report-kpi-icon"><Icono size={21} /></div>
                      <div>
                        <span>{dato.titulo}</span>
                        <strong>{dato.valor}</strong>
                        <small>{dato.detalle}</small>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="slg-report-chart-grid">
                <article className="slg-report-panel">
                  <div className="slg-report-panel-heading">
                    <div>
                      <span className="slg-report-overline">ESTADO DE TRÁMITES</span>
                      <h2>Distribución de solicitudes</h2>
                      <p>Cantidad y porcentaje por estado de revisión.</p>
                    </div>
                    <ClipboardList size={20} aria-hidden="true" />
                  </div>
                  <GraficoEstados data={pieData} total={total} altura={236} />
                </article>

                <article className="slg-report-panel">
                  <div className="slg-report-panel-heading">
                    <div>
                      <span className="slg-report-overline">DISTRIBUCIÓN ACADÉMICA</span>
                      <h2>Solicitudes por grado</h2>
                      <p>Solicitudes recibidas de 1° a 5° de secundaria.</p>
                    </div>
                    <BarChart2 size={20} aria-hidden="true" />
                  </div>
                  {barData.some(item => item.val > 0) ? (
                    <div className="slg-report-bars">
                      <ResponsiveContainer width="100%" height={288}>
                        <BarChart data={barData} margin={{ top: 27, right: 12, bottom: 0, left: 0 }}>
                          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#637995', fontSize: 11 }} />
                          <YAxis allowDecimals={false} width={28} axisLine={false} tickLine={false} tick={{ fill: '#8da0b5', fontSize: 11 }} />
                          <Tooltip cursor={{ fill: '#f1f5fb' }} formatter={(valor) => [valor, 'Solicitudes']} />
                          <Bar name="Solicitudes" dataKey="val" fill="#2856b8" radius={[7, 7, 0, 0]} maxBarSize={53}>
                            <LabelList dataKey="val" position="top" formatter={valor => valor > 0 ? valor : ''} style={{ fill: '#1f385a', fontWeight: 750, fontSize: 12 }} />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="slg-report-bars-empty">Todavía no hay solicitudes por grado.</div>
                  )}
                  <div className="slg-report-panel-footnote">El gráfico cuenta solicitudes, no alumnos únicos.</div>
                </article>
              </div>

              <section className="slg-report-table-panel" aria-label="Disponibilidad por sección">
                <div className="slg-report-table-heading">
                  <div>
                    <span className="slg-report-overline">CONTROL DE CAPACIDAD</span>
                    <h2>Ocupación por grado, sección y turno</h2>
                    <p>Resumen de los cupos configurados actualmente en el módulo de aulas.</p>
                  </div>
                  <span className="slg-report-table-count">{grados.length} secciones registradas</span>
                </div>
                <div className="slg-report-table-scroll">
                  <table className="slg-report-table">
                    <thead>
                      <tr>
                        <th scope="col">Grado y sección</th>
                        <th scope="col">Turno</th>
                        <th scope="col">Capacidad</th>
                        <th scope="col">Matriculados</th>
                        <th scope="col">Vacantes</th>
                        <th scope="col">Ocupación</th>
                      </tr>
                    </thead>
                    <tbody>
                      {grados.length ? grados.map(aula => {
                        const capacidad = Number(aula.capacidad) || 0;
                        const ocupadas = Number(aula.matriculados) || 0;
                        const vacantes = Math.max(0, capacidad - ocupadas);
                        const porcentaje = capacidad > 0 ? Math.min(100, Math.round(100 * ocupadas / capacidad)) : 0;
                        return (
                          <tr key={aula.id_aula}>
                            <td><strong>{aula.grado} · {aula.seccion}</strong></td>
                            <td><span className={`slg-report-shift ${aula.turno ? 'has-shift' : ''}`}>{aula.turno || 'Sin definir'}</span></td>
                            <td>{capacidad}</td>
                            <td>{ocupadas}</td>
                            <td><strong className={vacantes <= 5 ? 'is-low' : 'is-available'}>{vacantes}</strong></td>
                            <td>
                              <div className="slg-report-occupancy">
                                <div className="slg-report-progress" role="progressbar" aria-label={`Ocupación de ${aula.grado} sección ${aula.seccion}`} aria-valuenow={porcentaje} aria-valuemin={0} aria-valuemax={100}>
                                  <span style={{ width: `${porcentaje}%` }} />
                                </div>
                                <small>{porcentaje}%</small>
                              </div>
                            </td>
                          </tr>
                        );
                      }) : <tr><td colSpan={6} className="slg-report-no-rows">Todavía no hay secciones registradas.</td></tr>}
                    </tbody>
                  </table>
                </div>
                <footer className="slg-report-table-footer">
                  <Info size={15} />
                  Las plazas deberán calcularse por periodo antes de habilitar una nueva convocatoria escolar.
                </footer>
              </section>
              <div className="solo-impresion slg-report-print-footer" style={{ display: 'none' }}>
                Reporte generado desde el sistema de matrículas. Los datos deben verificarse antes de su uso oficial.
              </div>
            </section>
          )}

          {/* MODALES RESTRINGIDOS */}
          {mostrarModalGrado && esAdmin && (
            <div className="slg-aulas slg-aulas-overlay" role="presentation">
              <style>{ESTILOS_AULAS}</style>
              <div className="slg-aulas-dialog" role="dialog" aria-modal="true" aria-labelledby="slg-aula-modal-title">
                <header className="slg-aulas-dialog-header">
                  <div>
                    <span className="slg-aulas-overline">CONFIGURACIÓN ACADÉMICA</span>
                    <h2 id="slg-aula-modal-title">{gradoEdicion ? 'Editar sección' : 'Nueva sección'}</h2>
                    <p>{gradoEdicion ? 'Actualiza los datos permitidos de esta sección.' : 'Configura el grado, sección, turno y capacidad.'}</p>
                  </div>
                  <button type="button" className="slg-aulas-close" onClick={cerrarModalGrado} disabled={guardandoGrado} aria-label="Cerrar ventana"><X size={19} /></button>
                </header>
                <form className="slg-aulas-dialog-form" onSubmit={guardarNuevaSeccion}>
                  <div className="slg-aulas-dialog-fields">
                    {errorGrado && <div className="slg-aulas-alert is-full" role="alert"><AlertCircle size={18} />{errorGrado}</div>}
                    {gradoEdicion && Number(gradoEdicion.matriculados || 0) > 0 && <div className="slg-aulas-dialog-warning">
                      <LockKeyhole size={18} /><span>Esta aula tiene estudiantes contabilizados. Por seguridad, no se permite cambiar su grado, sección o turno desde esta pantalla; sí puedes ajustar la capacidad si no es inferior a la ocupación.</span>
                    </div>}
                    <div className="slg-aulas-field">
                      <label htmlFor="slg-grado">Grado académico *</label>
                      <select id="slg-grado" required value={nuevoGrado.grado} disabled={guardandoGrado || edicionDePeriodoCerrado || (gradoEdicion && Number(gradoEdicion.matriculados || 0) > 0)} onChange={e => setNuevoGrado({ ...nuevoGrado, grado: e.target.value })}>
                        <option value="">Seleccionar grado</option>
                        {['1° Sec', '2° Sec', '3° Sec', '4° Sec', '5° Sec'].map(g => <option key={g} value={g}>{g}</option>)}
                      </select>
                    </div>
                    <div className="slg-aulas-field">
                      <label htmlFor="slg-seccion">Sección *</label>
                      <input id="slg-seccion" required maxLength={1} pattern="[A-Z]" placeholder="Ej. A" value={nuevoGrado.seccion} disabled={guardandoGrado || edicionDePeriodoCerrado || (gradoEdicion && Number(gradoEdicion.matriculados || 0) > 0)} onChange={e => setNuevoGrado({ ...nuevoGrado, seccion: e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 1) })} />
                      <span className="slg-aulas-field-note">Solo una letra de la A a la Z (por ejemplo, A, B o C).</span>
                    </div>
                    <div className="slg-aulas-field">
                      <label htmlFor="slg-turno">Turno</label>
                      <select id="slg-turno" value={nuevoGrado.turno} disabled={guardandoGrado || (gradoEdicion && Number(gradoEdicion.matriculados || 0) > 0)} onChange={e => setNuevoGrado({ ...nuevoGrado, turno: e.target.value })}>
                        <option value="">Sin definir</option>
                        <option value="Mañana">Mañana</option>
                        <option value="Tarde">Tarde</option>
                      </select>
                      <span className="slg-aulas-field-note">Configúralo cuando el colegio confirme el horario.</span>
                    </div>
                    <div className="slg-aulas-field">
                      <label htmlFor="slg-capacidad">Capacidad máxima *</label>
                      <input id="slg-capacidad" type="number" min={1} max={30} step={1} required value={nuevoGrado.capacidad} disabled={guardandoGrado} onChange={e => setNuevoGrado({ ...nuevoGrado, capacidad: e.target.value === '' ? '' : Math.min(30, Math.max(1, Math.trunc(Number(e.target.value) || 1))) })} />
                      <span className="slg-aulas-field-note">Máximo 30 estudiantes por sección. No puede ser inferior a los ya matriculados.</span>
                    </div>
                    <div className="slg-aulas-dialog-warning"><Info size={18} /><span>{gradoEdicion && periodoGrados ? `El turno y la capacidad se guardarán para ${periodoAulasSeleccionado?.nombre_periodo || 'el periodo seleccionado'}, sin modificar las matrículas de otros años.` : 'La configuración se guardará en Supabase. No asigna automáticamente estudiantes ni modifica matrículas existentes.'}</span></div>
                  </div>
                  <footer className="slg-aulas-dialog-footer">
                    <button type="button" className="slg-aulas-cancel" onClick={cerrarModalGrado} disabled={guardandoGrado}>Cancelar</button>
                    <button type="submit" className="slg-aulas-save" disabled={guardandoGrado}>{guardandoGrado ? 'Guardando...' : gradoEdicion ? 'Guardar cambios' : 'Crear sección'}</button>
                  </footer>
                </form>
              </div>
            </div>
          )}

          {modalTramite && (
            <div className="slg-mat-overlay" role="presentation">
              <div className="slg-mat-dialog" role="dialog" aria-modal="true" aria-labelledby="slg-dialog-title">
                <header className="slg-mat-dialog-header">
                  <div><span className="slg-mat-kicker">EXPEDIENTE #{String(modalTramite.solicitud.id_solicitud).padStart(4, '0')}</span>
                    <h2 id="slg-dialog-title">{{ verificar: 'Verificación de parentesco', aprobar: 'Aprobar matrícula', observar: 'Registrar observación', rechazar: 'Rechazar solicitud' }[modalTramite.tipo]}</h2>
                    <p>Confirma los datos del expediente antes de registrar una decisión.</p>
                  </div>
                  <button type="button" className="slg-mat-dialog-x" aria-label="Cerrar ventana" disabled={procesandoTramite} onClick={() => { setModalTramite(null); setErrorSolicitudes(''); }}><X size={20} /></button>
                </header>
                <form onSubmit={confirmarTramite} className="slg-mat-dialog-form">
                  <div className="slg-mat-dialog-scroll">
                    <div className="slg-mat-dialog-ident">
                      <span className="slg-mat-dialog-icon"><UserRound size={22} /></span>
                      <div><small>ESTUDIANTE</small><strong>{[modalTramite.solicitud.primer_nombre, modalTramite.solicitud.segundo_nombre, modalTramite.solicitud.apellido_paterno, modalTramite.solicitud.apellido_materno].filter(Boolean).join(' ')}</strong><p>{modalTramite.solicitud.grado_solicitado || modalTramite.solicitud.grado || 'Grado pendiente'} · {modalTramite.solicitud.nombre_periodo || 'Periodo pendiente'}</p></div>
                    </div>
                    {errorSolicitudes && <div className="slg-mat-alert is-error" role="alert"><AlertTriangle size={18} /><span>{errorSolicitudes}</span></div>}
                    {modalTramite.tipo === 'verificar' && <>
                      <div className="slg-mat-dialog-step"><span>01</span><div><h3>Identidad y documentos</h3><p>Verifica el expediente antes de confirmar el parentesco.</p></div></div>
                      <div className="slg-mat-doc-panel">
                        <div className="slg-mat-doc-panel-heading"><div><small>APODERADO REGISTRADO</small><strong>{[modalTramite.solicitud.nombres_apoderado, modalTramite.solicitud.apellidos_apoderado].filter(Boolean).join(' ') || 'Sin identificar'}</strong></div><ShieldCheck size={22} /></div>
                        <div className="slg-mat-doc-rows">
                          {documentos.filter(d => Number(d.id_alumno) === Number(modalTramite.solicitud.id_alumno)).length ? documentos.filter(d => Number(d.id_alumno) === Number(modalTramite.solicitud.id_alumno)).map(d => <div key={d.id_documento}><span><FileCheck2 size={16} />{d.tipo_documento || 'Documento'}</span><b className={d.estado === 'Validado' ? 'is-good' : 'is-warn'}>{d.estado || 'Pendiente'}</b></div>) : <p className="slg-mat-doc-empty"><AlertCircle size={17} />No hay documentos registrados para este estudiante. Se requiere comprobación documental antes de verificar el vínculo.</p>}
                        </div>
                        <button type="button" className="slg-mat-link" onClick={() => { setModalTramite(null); setModuloActivo('documentos'); }}><FolderOpen size={16} /> Consultar módulo Documentos <ChevronRight size={15} /></button>
                      </div>
                      <div className="slg-mat-dialog-step"><span>02</span><div><h3>Parentesco acreditado</h3><p>Selecciona la relación sustentada por la documentación.</p></div></div>
                      <label className="slg-mat-label">Relación con el estudiante <select required value={parentesco} onChange={e => setParentesco(e.target.value)}><option value="">Seleccionar...</option><option value="Padre">Padre</option><option value="Madre">Madre</option><option value="Tutor">Tutor</option><option value="Otro familiar">Otro familiar</option></select></label>
                      <div className="slg-mat-dialog-step"><span>03</span><div><h3>Declaración de verificación</h3><p>Marca únicamente las comprobaciones que realizaste.</p></div></div>
                      <div className="slg-mat-checks">
                        <label><input type="checkbox" checked={identidadComprobada} onChange={e => setIdentidadComprobada(e.target.checked)} /><span>He contrastado la identidad del apoderado con su documento.</span></label>
                        <label><input type="checkbox" checked={documentacionComprobada} onChange={e => setDocumentacionComprobada(e.target.checked)} /><span>He comprobado la evidencia que acredita el vínculo o la tutela.</span></label>
                      </div>
                      <p className="slg-mat-legal-note"><Info size={16} />Seleccionar un parentesco no verifica por sí solo la identidad ni los documentos. La revisión corresponde al personal autorizado.</p>
                    </>}
                    {modalTramite.tipo === 'aprobar' && <>
                      {!modalTramite.solicitud.vinculo_verificado && <div className="slg-mat-alert is-error"><AlertTriangle size={18} /><span>Antes de aprobar, verifica el vínculo del apoderado.</span></div>}
                      <div className="slg-mat-dialog-step"><span>01</span><div><h3>Asignar sección</h3><p>El sistema comprobará nuevamente la disponibilidad en el servidor.</p></div></div>
                      <label className="slg-mat-label">Grado, sección y turno disponibles
                        <select required value={aulaSeleccionada} onChange={e => setAulaSeleccionada(e.target.value)}>
                          <option value="">Seleccionar sección...</option>
                          {grados.filter(g => g.grado === (modalTramite.solicitud.grado_solicitado || modalTramite.solicitud.grado) && ['Mañana', 'Tarde'].includes(g.turno) && Number(g.capacidad) > Number(g.matriculados || 0)).map(g => <option key={g.id_aula} value={g.id_aula}>{g.grado} · {g.seccion}{g.turno ? ` · ${g.turno}` : ''} · {Number(g.capacidad) - Number(g.matriculados || 0)} vacantes</option>)}
                        </select>
                      </label>
                      {!grados.some(g => g.grado === (modalTramite.solicitud.grado_solicitado || modalTramite.solicitud.grado) && ['Mañana', 'Tarde'].includes(g.turno) && Number(g.capacidad) > Number(g.matriculados || 0)) && (
                        <div className="slg-mat-legal-note"><AlertCircle size={16} />No hay secciones disponibles con turno definido para este grado. Configúralas en «Grados y secciones» antes de aprobar.</div>
                      )}
                      <div className="slg-mat-legal-note"><LockKeyhole size={16} />La aprobación cambiará el estado de la solicitud y ocupará una vacante. No puede deshacerse desde esta pantalla.</div>
                    </>}
                    {(modalTramite.tipo === 'observar' || modalTramite.tipo === 'rechazar') && <>
                      <div className="slg-mat-dialog-step"><span>01</span><div><h3>{modalTramite.tipo === 'rechazar' ? 'Motivo del rechazo' : 'Detalle de la observación'}</h3><p>Escribe un motivo claro, específico y respetuoso que el apoderado pueda comprender.</p></div></div>
                      <label className="slg-mat-label">Descripción obligatoria <textarea required rows={5} maxLength={1000} value={motivoTramite} onChange={e => setMotivoTramite(e.target.value)} placeholder="Describe el motivo y, si corresponde, qué documento o dato debe corregirse." /></label>
                      <div className="slg-mat-character-count">{motivoTramite.length} / 1000 caracteres</div>
                      {modalTramite.tipo === 'rechazar' && <div className="slg-mat-legal-note"><AlertTriangle size={16} />El rechazo es una decisión final para este trámite. Comprueba el motivo antes de continuar.</div>}
                    </>}
                  </div>
                  <footer className="slg-mat-dialog-footer">
                    <button type="button" className="slg-mat-btn slg-mat-btn-secondary" disabled={procesandoTramite} onClick={() => { setModalTramite(null); setErrorSolicitudes(''); }}>Cancelar</button>
                    <button type="submit" className={`slg-mat-btn ${modalTramite.tipo === 'rechazar' ? 'slg-mat-btn-danger' : 'slg-mat-btn-primary'}`} disabled={procesandoTramite || (modalTramite.tipo === 'aprobar' && (!modalTramite.solicitud.vinculo_verificado || !aulaSeleccionada)) || (modalTramite.tipo === 'verificar' && (!parentesco || !identidadComprobada || !documentacionComprobada)) || ((modalTramite.tipo === 'observar' || modalTramite.tipo === 'rechazar') && !motivoTramite.trim())}>
                      {procesandoTramite ? 'Guardando...' : ({ verificar: 'Confirmar verificación', aprobar: 'Aprobar matrícula', observar: 'Guardar observación', rechazar: 'Confirmar rechazo' }[modalTramite.tipo])}
                    </button>
                  </footer>
                </form>
              </div>
            </div>
          )}

          {mostrarModalObservarDoc && documentoSeleccionado && (
            <div className="slg-docs" aria-label="Revisión documental">
              <style>{ESTILOS_DOCUMENTOS}</style>
              <div className="slg-docs-overlay" role="presentation">
                <div className="slg-docs-dialog" role="dialog" aria-modal="true" aria-labelledby="slg-docs-dialog-title">
                  <header className="slg-docs-dialog-header">
                    <div><span className="slg-docs-overline">EXPEDIENTE #{String(documentoSeleccionado.id_documento).padStart(4, '0')}</span>
                      <h2 id="slg-docs-dialog-title">Revisión documental</h2>
                      <p>Confirma el contenido del documento antes de registrar una decisión.</p>
                    </div>
                    <button type="button" className="slg-docs-dialog-close" aria-label="Cerrar" disabled={procesandoDocumento} onClick={cerrarRevisionDocumento}><X size={20} /></button>
                  </header>
                  <form onSubmit={confirmarObservacionDoc} style={{ display: 'contents' }}>
                    <div className="slg-docs-dialog-body">
                      {errorDocumentos && <div className="slg-docs-feedback" role="alert" style={{ margin: 0 }}><AlertCircle size={17} />{errorDocumentos}</div>}
                      <div className="slg-docs-file-details">
                        <span className="slg-docs-item-icon"><FileText size={23} /></span>
                        <div><strong>{documentoSeleccionado.tipo_documento || 'Documento'}</strong>
                          <span>{[documentoSeleccionado.primer_nombre, documentoSeleccionado.apellido_paterno].filter(Boolean).join(' ')} · DNI {documentoSeleccionado.numero_documento || 'Sin registro'}</span>
                          <span>{documentoSeleccionado.archivo_nombre || 'Sin archivo adjunto'}{documentoSeleccionado.archivo_bytes ? ` · ${(Number(documentoSeleccionado.archivo_bytes) / 1024).toFixed(0)} KB` : ''}</span>
                        </div>
                      </div>
                      {!documentoSeleccionado.tiene_archivo ? <div className="slg-docs-warning"><AlertTriangle size={18} />Este registro no tiene un archivo adjunto. No puede validarse como evidencia. Puedes registrar una observación para solicitar la documentación necesaria.</div>
                        : <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                          <button className="slg-docs-download" type="button" disabled={procesandoDocumento} onClick={() => descargarDocumento(documentoSeleccionado)}><Download size={17} /> Descargar evidencia</button>
                          <span style={{ fontSize: 12, color: '#70849a' }}>Archivo protegido: descárgalo para examinarlo.</span>
                        </div>}
                      <div>
                        <div className="slg-docs-field-label" style={{ marginBottom: 10 }}>Decisión de Secretaría</div>
                        <div className="slg-docs-radio-row">
                          <label className={decisionDocumento === 'Validado' ? 'is-selected' : ''}><input type="radio" name="decision-documental" value="Validado" checked={decisionDocumento === 'Validado'} disabled={!documentoSeleccionado.tiene_archivo || procesandoDocumento} onChange={() => setDecisionDocumento('Validado')} /> Validar documento</label>
                          <label className={decisionDocumento === 'Observado' ? 'is-selected' : ''}><input type="radio" name="decision-documental" value="Observado" checked={decisionDocumento === 'Observado'} disabled={procesandoDocumento} onChange={() => setDecisionDocumento('Observado')} /> Observar documento</label>
                        </div>
                      </div>
                      {decisionDocumento === 'Validado' ? (
                        <label className="slg-docs-check">
                          <input type="checkbox" checked={revisionConfirmada} disabled={procesandoDocumento || !documentoSeleccionado.tiene_archivo} onChange={e => setRevisionConfirmada(e.target.checked)} />
                          <span>He descargado y revisado el contenido de la evidencia y comprobado que corresponde a los datos del expediente. Comprendo que este control no verifica automáticamente la autenticidad.</span>
                        </label>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                          <label className="slg-docs-field-label" htmlFor="slg-motivo-doc">Motivo de observación *</label>
                          <textarea id="slg-motivo-doc" required maxLength={1000} value={motivoObservacionDoc} onChange={e => setMotivoObservacionDoc(e.target.value)} placeholder="Indica qué falta, qué dato no coincide o por qué el archivo requiere corrección..." />
                          <span style={{ fontSize: 11, color: '#8595ab', alignSelf: 'flex-end' }}>{motivoObservacionDoc.length} / 1000</span>
                        </div>
                      )}
                      <div className="slg-docs-warning"><Info size={18} />La validación registra la decisión del usuario autenticado y su fecha. No acredita por sí sola el parentesco: este debe comprobarse en el expediente de matrícula.</div>
                    </div>
                    <footer className="slg-docs-dialog-footer">
                      <button type="button" className="slg-docs-cancel" disabled={procesandoDocumento} onClick={cerrarRevisionDocumento}>Cancelar</button>
                      <button type="submit" className="slg-docs-save" disabled={procesandoDocumento || (decisionDocumento === 'Validado' && (!documentoSeleccionado.tiene_archivo || !revisionConfirmada)) || (decisionDocumento === 'Observado' && !motivoObservacionDoc.trim())}>
                        {procesandoDocumento ? 'Guardando...' : decisionDocumento === 'Validado' ? 'Confirmar validación' : 'Guardar observación'}
                      </button>
                    </footer>
                  </form>
                </div>
              </div>
            </div>
          )}

          {mostrarModalUsuario && esAdmin && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15, 23, 42, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, backdropFilter: 'blur(4px)' }}>
              <div style={{ backgroundColor: 'white', borderRadius: '12px', width: '450px', padding: '30px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px', paddingBottom: '15px', borderBottom: '1px solid #e2e8f0' }}>
                  <h2 style={{ margin: 0, fontSize: '20px', color: '#0f172a' }}>Registrar Personal Administrativo</h2>
                  <button onClick={() => setMostrarModalUsuario(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} color="#64748b" /></button>
                </div>
                {errorNuevoUsuario && <p role="alert" style={{ fontSize: 13, color: '#b91c1c', padding: '10px 12px', background: '#fff1f2', borderRadius: 8 }}>{errorNuevoUsuario}</p>}
                <form onSubmit={guardarNuevoUsuario} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  <div><label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Nombres Completos *</label><input required type="text" placeholder="Ej: Ana María..." value={nuevoUsuario.nombres} onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, nombres: e.target.value })} style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', outline: 'none', boxSizing: 'border-box' }} /></div>
                  <div><label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Correo Institucional (Login) *</label><input required type="email" placeholder="correo@colegio.edu.pe" value={nuevoUsuario.correo} onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, correo: e.target.value })} style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', outline: 'none', boxSizing: 'border-box' }} /></div>
                  <div style={{ display: 'flex', gap: '15px' }}>
                    <div style={{ flex: 1 }}><label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Contraseña *</label><input required type="password" placeholder="Mínimo 12 caracteres" minLength="12" value={nuevoUsuario.password} onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, password: e.target.value })} style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', outline: 'none', boxSizing: 'border-box' }} /></div>
                    <div style={{ flex: 1 }}><label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '500' }}>Nivel de Acceso *</label><select required value={nuevoUsuario.rol} onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, rol: e.target.value })} style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', outline: 'none', boxSizing: 'border-box' }}><option value="Secretaria">Secretaría (Estándar)</option></select></div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '15px' }}><button type="button" onClick={() => setMostrarModalUsuario(false)} style={{ padding: '10px 15px', backgroundColor: 'white', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' }}>Cancelar</button><button type="submit" style={{ padding: '10px 15px', backgroundColor: '#2563eb', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' }} disabled={guardandoNuevoUsuario}>{guardandoNuevoUsuario ? 'Guardando...' : 'Crear Usuario'}</button></div>
                </form>
              </div>
            </div>
          )}

          {mostrarModalPeriodo && esAdmin && (
            <div className="slg-periodos-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget && !guardandoPeriodo) setMostrarModalPeriodo(false); }}>
              <div className="slg-periodos-dialog" role="dialog" aria-modal="true" aria-labelledby="titulo-periodo">
                <div className="slg-periodos-dialog-head">
                  <div><span className="slg-periodos-eyebrow">CONFIGURACIÓN ACADÉMICA</span><h2 id="titulo-periodo">Registrar periodo lectivo</h2><p>Define las fechas del nuevo año escolar.</p></div>
                  <button type="button" aria-label="Cerrar ventana" onClick={() => setMostrarModalPeriodo(false)} disabled={guardandoPeriodo}><X size={20} /></button>
                </div>
                <form onSubmit={guardarNuevoPeriodo}>
                  <div className="slg-periodos-dialog-body">
                    {errorPeriodo && <div className="slg-periodos-alert" role="alert"><AlertCircle size={17} />{errorPeriodo}</div>}
                    <label className="slg-periodos-field">Nombre del periodo *
                      <input required maxLength={100} type="text" placeholder="Ej. Año Escolar 2028" value={nuevoPeriodo.nombre_periodo} onChange={(e) => setNuevoPeriodo({ ...nuevoPeriodo, nombre_periodo: e.target.value })} />
                    </label>
                    <div className="slg-periodos-date-grid">
                      <label className="slg-periodos-field">Fecha de inicio *
                        <input required type="date" value={nuevoPeriodo.fecha_inicio} onChange={(e) => setNuevoPeriodo({ ...nuevoPeriodo, fecha_inicio: e.target.value })} />
                      </label>
                      <label className="slg-periodos-field">Fecha de cierre *
                        <input required type="date" min={nuevoPeriodo.fecha_inicio || undefined} value={nuevoPeriodo.fecha_fin} onChange={(e) => setNuevoPeriodo({ ...nuevoPeriodo, fecha_fin: e.target.value })} />
                      </label>
                    </div>
                    <div className="slg-periodos-modal-note"><Info size={18} /><span>Se registrará como <strong>Cerrado</strong>. No modificará las matrículas ni activará automáticamente un nuevo año escolar.</span></div>
                  </div>
                  <div className="slg-periodos-dialog-footer">
                    <button type="button" className="slg-periodos-btn-light" onClick={() => setMostrarModalPeriodo(false)} disabled={guardandoPeriodo}>Cancelar</button>
                    <button type="submit" className="slg-periodos-btn-primary" disabled={guardandoPeriodo}>{guardandoPeriodo ? 'Guardando...' : 'Guardar periodo'}</button>
                  </div>
                </form>
              </div>
            </div>
          )}



        </div>
      </div>
    </div>
  );
}
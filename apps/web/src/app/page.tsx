'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';
import { TrainFront, ArrowRightLeft, CalendarDays, Search, ShieldCheck, Clock3, Ticket } from 'lucide-react';

type Station = { code: string; name: string; city: string };
type TrainResult = {
  train: { id: string; number: string; name: string };
  source: Station; destination: Station;
  classes: { id: string; code: string; name: string; farePaise: number; available: number }[];
};

export default function Home() {
  const [from, setFrom] = useState('CSMT');
  const [to, setTo] = useState('PUNE');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [results, setResults] = useState<TrainResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function search() {
    setLoading(true); setError(''); setResults([]);
    try {
      const data = await api<TrainResult[]>(`/trains/search?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${date}`);
      setResults(data);
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to search trains'); }
    finally { setLoading(false); }
  }

  return <main>
    <header className="bg-[#102849] text-white">
      <div className="container flex items-center justify-between py-5">
        <Link href="/" className="flex items-center gap-2 text-xl font-black"><TrainFront /> RailWay</Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/tracking" className="hover:text-amber-300">Train status</Link><Link href="/account" className="hover:text-amber-300">My bookings</Link><Link href="/login" className="hover:text-amber-300">Login</Link>
          <Link href="/register" className="rounded-lg bg-amber-400 px-4 py-2 font-bold text-slate-950">Create account</Link>
        </nav>
      </div>
    </header>

    <section className="bg-gradient-to-br from-[#102849] via-[#164e9b] to-[#2876bd] pb-28 pt-12 text-white">
      <div className="container">
        <div className="max-w-2xl">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold tracking-wide"><ShieldCheck size={14}/> SIMPLE • SECURE • SMART</p>
          <h1 className="text-4xl font-black leading-tight md:text-6xl">Your journey begins with a better booking experience.</h1>
          <p className="mt-4 max-w-xl text-blue-100">Search trains, compare classes, reserve seats and manage your trips in one place.</p>
        </div>
      </div>
    </section>

    <section className="container -mt-20">
      <div className="card p-5 md:p-7">
        <div className="mb-5 flex items-center gap-2 font-bold text-[#17375f]"><Search size={19}/> Find your train</div>
        <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr_1fr_auto] md:items-end">
          <label className="text-sm font-semibold">From station
            <input className="field mt-2" value={from} onChange={e=>setFrom(e.target.value.toUpperCase())} placeholder="Station code e.g. CSMT"/>
          </label>
          <button className="mb-1 hidden rounded-full border p-3 md:block" onClick={()=>{setFrom(to);setTo(from)}} aria-label="Swap stations"><ArrowRightLeft size={18}/></button>
          <label className="text-sm font-semibold">To station
            <input className="field mt-2" value={to} onChange={e=>setTo(e.target.value.toUpperCase())} placeholder="Station code e.g. PUNE"/>
          </label>
          <label className="text-sm font-semibold">Journey date
            <input className="field mt-2" type="date" min={new Date().toISOString().slice(0,10)} value={date} onChange={e=>setDate(e.target.value)}/>
          </label>
          <button className="btn h-[46px] gap-2" onClick={search} disabled={loading}><Search size={17}/>{loading?'Searching':'Search trains'}</button>
        </div>
        <p className="mt-3 text-xs text-slate-500">Use station codes for this starter version. Example: CSMT → PUNE.</p>
      </div>
    </section>

    <section className="container py-10">
      {error && <p className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {results.length > 0 && <div className="mb-5 flex items-center justify-between"><h2 className="text-xl font-extrabold">Available trains</h2><span className="text-sm muted">{results.length} result(s)</span></div>}
      <div className="grid gap-4">
        {results.map(item=><article key={item.train.id} className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><p className="text-lg font-extrabold">{item.train.name}</p><p className="text-sm muted">Train {item.train.number}</p></div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">Schedule listed</span>
          </div>
          <div className="my-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <div><p className="text-2xl font-black">{item.source.code}</p><p className="text-sm muted">{item.source.city}</p></div>
            <div className="flex items-center gap-2 text-slate-400"><div className="h-px w-10 bg-slate-200"/><TrainFront/><div className="h-px w-10 bg-slate-200"/></div>
            <div className="text-right"><p className="text-2xl font-black">{item.destination.code}</p><p className="text-sm muted">{item.destination.city}</p></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {item.classes.map(cls=><div key={cls.id} className="rounded-xl border border-slate-200 p-3">
              <div className="flex justify-between"><b>{cls.code}</b><b>₹{(cls.farePaise/100).toFixed(2)}</b></div>
              <p className="mt-1 text-xs muted">{cls.name} · {cls.available} seats shown available</p>
              <Link href={`/booking/${cls.id}?date=${date}&train=${encodeURIComponent(item.train.name+' ('+item.train.number+')')}&name=${encodeURIComponent(cls.name)}&fare=${cls.farePaise}`} className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-blue-700">Book tickets <Ticket size={15}/></Link>
            </div>)}
          </div>
        </article>)}
      </div>
      {results.length===0 && !loading && <div className="grid gap-4 pt-8 md:grid-cols-3">
        {[['Live journey tools','Check running status and delays.','Clock3'],['Easy ticket management','Keep your bookings organised.','Ticket'],['Secure payments','Pay safely in Stripe test mode.','ShieldCheck']].map(([title,desc],i)=><div className="card p-5" key={title}><div className="mb-3 inline-flex rounded-xl bg-blue-50 p-3 text-blue-800">{i===0?<Clock3/>:i===1?<Ticket/>:<ShieldCheck/>}</div><h3 className="font-extrabold">{title}</h3><p className="mt-1 text-sm muted">{desc}</p></div>)}
      </div>}
    </section>
    <footer className="mt-10 bg-[#102849] py-8 text-center text-xs text-blue-100">Demo railway reservation platform · Not affiliated with IRCTC or Indian Railways.</footer>
  </main>;
}

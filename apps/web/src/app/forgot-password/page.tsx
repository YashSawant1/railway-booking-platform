'use client';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';

export default function ForgotPasswordPage(){
  const [destination,setDestination]=useState('');const [purpose,setPurpose]=useState<'RESET_PASSWORD'|'LOGIN'>('RESET_PASSWORD');
  const [code,setCode]=useState('');const [newPassword,setNewPassword]=useState('');const [message,setMessage]=useState('');const [error,setError]=useState('');
  async function request(){try{setError('');const r=await api<any>('/auth/otp/request',{method:'POST',body:JSON.stringify({destination,purpose})});setMessage(r.developmentOtp?`Development OTP: ${r.developmentOtp}`:r.message);}catch(e){setError(e instanceof Error?e.message:'Request failed');}}
  async function reset(){try{setError('');const r=await api<any>('/auth/otp/verify',{method:'POST',body:JSON.stringify({destination,purpose,code,newPassword})});setMessage(r.message);}catch(e){setError(e instanceof Error?e.message:'Reset failed');}}
  return <main className="container flex min-h-screen items-center justify-center py-10"><div className="card w-full max-w-md p-7"><Link href="/login" className="text-sm font-bold text-blue-700">← Back to login</Link><h1 className="mt-5 text-3xl font-black">Reset password</h1>
    <div className="mt-6 space-y-4"><label className="block text-sm font-semibold">Registered email or mobile<input className="field mt-2" value={destination} onChange={e=>setDestination(e.target.value)} /></label><button className="btn w-full" onClick={request}>Send reset OTP</button><label className="block text-sm font-semibold">OTP<input className="field mt-2" value={code} onChange={e=>setCode(e.target.value)} maxLength={6}/></label><label className="block text-sm font-semibold">New password<input className="field mt-2" type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} minLength={8}/></label><button className="btn w-full" onClick={reset}>Reset password</button></div>
    {message&&<p className="mt-3 text-sm text-emerald-700">{message}</p>}{error&&<p className="mt-3 text-sm text-red-600">{error}</p>}
  </div></main>;
}

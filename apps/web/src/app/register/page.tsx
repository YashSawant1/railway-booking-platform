'use client';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';

export default function RegisterPage() {
  const [form,setForm]=useState({fullName:'',email:'',mobile:'+91',password:''});
  const [message,setMessage]=useState(''); const [otp,setOtp]=useState(''); const [destination,setDestination]=useState('');
  const [error,setError]=useState('');
  const update=(key:string,value:string)=>setForm(old=>({...old,[key]:value}));
  async function register(e:React.FormEvent){
    e.preventDefault();setError('');setMessage('');
    try{
      const result=await api<any>('/auth/register',{method:'POST',body:JSON.stringify(form)});
      setDestination(form.email);setMessage(result.developmentOtp?`Development OTP: ${result.developmentOtp}`:result.message);
    }catch(err){setError(err instanceof Error?err.message:'Registration failed');}
  }
  async function verify(){
    try{
      const result=await api<any>('/auth/otp/verify',{method:'POST',body:JSON.stringify({destination,purpose:'VERIFY_EMAIL',code:otp})});
      setMessage(result.message);
    }catch(err){setError(err instanceof Error?err.message:'OTP verification failed');}
  }
  return <main className="container flex min-h-screen items-center justify-center py-10"><div className="card w-full max-w-lg p-7">
    <Link href="/" className="text-sm font-bold text-blue-700">← Back to home</Link>
    <h1 className="mt-5 text-3xl font-black">Create your account</h1><p className="mt-2 text-sm muted">Email and mobile number are both required.</p>
    {!destination?<form onSubmit={register} className="mt-6 space-y-4">
      {([['fullName','Full name','text'],['email','Email address','email'],['mobile','Mobile number (E.164 format)','tel'],['password','Password (minimum 8 characters)','password']] as const).map(([key,label,type])=><label key={key} className="block text-sm font-semibold">{label}<input className="field mt-2" type={type} value={form[key]} onChange={e=>update(key,e.target.value)} required minLength={key==='password'?8:undefined}/></label>)}
      <button className="btn w-full">Create account</button>
    </form>:<div className="mt-6 space-y-3"><p className="text-sm">{message}</p><label className="block text-sm font-semibold">Email verification OTP<input className="field mt-2" value={otp} onChange={e=>setOtp(e.target.value)} maxLength={6}/></label><button className="btn w-full" onClick={verify}>Verify email</button></div>}
    {error&&<p className="mt-3 text-sm text-red-600">{error}</p>}
    {message&&<p className="mt-3 text-sm text-emerald-700">{message}</p>}
    <p className="mt-5 text-sm muted">Already registered? <Link href="/login" className="font-bold text-blue-700">Sign in</Link></p>
  </div></main>;
}

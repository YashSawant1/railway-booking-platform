import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Railway — Train tickets made simple',
  description: 'A modern railway ticket booking demo platform.',
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

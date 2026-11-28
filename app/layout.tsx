import '@/styles/globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Prompt-to-Experiment Studio',
  description: 'AI-generated Flagsmith experiment provisioning',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full bg-gray-900 text-white">
      <body className="h-full flex flex-col items-center p-4">
        {children}
        <footer className="mt-8 text-sm text-gray-400">
          Made by ROSHAN KUMAR
        </footer>
      </body>
    </html>
  );
}

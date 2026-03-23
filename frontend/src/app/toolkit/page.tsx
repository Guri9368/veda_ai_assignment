'use client';
import Sidebar from '../../components/Sidebar';
import TopBar from '../../components/TopBar';
import { Sparkles } from 'lucide-react';

export default function ToolkitPage() {
  return (
    <div className="flex min-h-screen bg-[#f5f5f5]">
      <Sidebar />
      <div className="flex-1 ml-[260px] flex flex-col">
        <TopBar title="AI Teacher's Toolkit" />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 bg-orange-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Sparkles size={28} className="text-orange-400" />
            </div>
            <h2 className="text-base font-semibold text-gray-700">AI Teacher's Toolkit</h2>
            <p className="text-sm text-gray-400 mt-1">Coming soon</p>
          </div>
        </main>
      </div>
    </div>
  );
}

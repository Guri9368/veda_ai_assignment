'use client';
import Sidebar from '../../components/Sidebar';
import TopBar from '../../components/TopBar';
import { BookOpen } from 'lucide-react';

export default function LibraryPage() {
  return (
    <div className="flex min-h-screen bg-[#f5f5f5]">
      <Sidebar />
      <div className="flex-1 ml-[260px] flex flex-col">
        <TopBar title="My Library" />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <BookOpen size={28} className="text-gray-300" />
            </div>
            <h2 className="text-base font-semibold text-gray-700">My Library</h2>
            <p className="text-sm text-gray-400 mt-1">Coming soon</p>
          </div>
        </main>
      </div>
    </div>
  );
}

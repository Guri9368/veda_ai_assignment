'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Search, Filter, ClipboardList } from 'lucide-react';
import toast from 'react-hot-toast';
import Sidebar from '../../components/Sidebar';
import TopBar from '../../components/TopBar';
import AssignmentCard from '../../components/AssignmentCard';
import { useAssessmentStore } from '../../store/assessmentStore';
import { fetchAssignments, deleteAssignment } from '../../lib/api';
import { useWebSocket } from '../../hooks/useWebSocket';

export default function AssignmentsPage() {
  const { assignments, setAssignments, removeAssignment } = useAssessmentStore();
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');

  useWebSocket(); // Global WS connection

  useEffect(() => {
    (async () => {
      try {
        const data = await fetchAssignments();
        setAssignments(data);
      } catch {
        toast.error('Failed to load assignments');
      } finally {
        setLoading(false);
      }
    })();
  }, [setAssignments]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this assignment?')) return;
    try {
      await deleteAssignment(id);
      removeAssignment(id);
      toast.success('Assignment deleted');
    } catch {
      toast.error('Failed to delete');
    }
  };

  const filtered = assignments.filter((a) =>
    a.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex min-h-screen bg-[#f5f5f5]">
      <Sidebar />

      <div className="flex-1 ml-[260px] flex flex-col min-h-screen">
        <TopBar title="Assignment" breadcrumb="Assignment" />

        <main className="flex-1 p-6">
          {/* Page Header */}
          <div className="mb-5">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <h1 className="text-lg font-bold text-gray-900">Assignments</h1>
            </div>
            <p className="text-sm text-gray-500 ml-4">Manage and create assignments for your classes.</p>
          </div>

          {/* Toolbar */}
          <div className="flex items-center gap-3 mb-6">
            <button className="btn-outline text-xs gap-1.5">
              <Filter size={13} />
              Filter By
            </button>
            <div className="flex-1 max-w-sm relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search Assignment"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E85D2B]/20 focus:border-[#E85D2B]"
              />
            </div>
          </div>

          {/* Empty state */}
          {!loading && filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-20 h-20 mb-6 relative">
                <div className="absolute inset-0 rounded-full bg-gray-100 flex items-center justify-center">
                  <ClipboardList size={32} className="text-gray-300" />
                </div>
                <div className="absolute -top-1 -right-1 w-7 h-7 bg-red-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm font-bold">✕</span>
                </div>
              </div>
              <h2 className="text-base font-semibold text-gray-800 mb-2">
                {search ? 'No matching assignments' : 'No assignments yet'}
              </h2>
              <p className="text-sm text-gray-400 max-w-xs mb-6">
                {search
                  ? 'Try a different search term.'
                  : 'Create your first assignment to start collecting and grading student submissions.'}
              </p>
              {!search && (
                <Link href="/assignments/create" className="btn-primary">
                  <Plus size={15} />
                  Create Your First Assignment
                </Link>
              )}
            </div>
          )}

          {/* Loading skeleton */}
          {loading && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="card p-4 animate-pulse">
                  <div className="h-4 bg-gray-100 rounded w-3/4 mb-3" />
                  <div className="h-3 bg-gray-100 rounded w-1/3 mb-4" />
                  <div className="h-3 bg-gray-100 rounded w-1/2" />
                </div>
              ))}
            </div>
          )}

          {/* Grid */}
          {!loading && filtered.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map((assignment) => (
                <AssignmentCard
                  key={assignment._id}
                  assignment={assignment}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

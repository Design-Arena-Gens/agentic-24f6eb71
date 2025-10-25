'use client'

import { supabase, Page } from '@/lib/supabase'
import { User } from '@supabase/supabase-js'
import { Plus, FileText, Trash2, LogOut, ChevronRight } from 'lucide-react'
import { useState } from 'react'

interface SidebarProps {
  pages: Page[]
  selectedPageId: string | null
  onSelectPage: (id: string) => void
  onCreatePage: (parentId?: string | null) => void
  onDeletePage: (id: string) => void
  user: User
}

export function Sidebar({
  pages,
  selectedPageId,
  onSelectPage,
  onCreatePage,
  onDeletePage,
  user,
}: SidebarProps) {
  const [expandedPages, setExpandedPages] = useState<Set<string>>(new Set())

  const handleSignOut = async () => {
    await supabase.auth.signOut()
  }

  const toggleExpanded = (pageId: string) => {
    const newExpanded = new Set(expandedPages)
    if (newExpanded.has(pageId)) {
      newExpanded.delete(pageId)
    } else {
      newExpanded.add(pageId)
    }
    setExpandedPages(newExpanded)
  }

  const rootPages = pages.filter(p => !p.parent_id)
  const getChildPages = (parentId: string) => pages.filter(p => p.parent_id === parentId)

  const renderPage = (page: Page, level = 0) => {
    const hasChildren = getChildPages(page.id).length > 0
    const isExpanded = expandedPages.has(page.id)
    const isSelected = selectedPageId === page.id

    return (
      <div key={page.id}>
        <div
          className={`flex items-center gap-1 px-2 py-1.5 rounded-md cursor-pointer group ${
            isSelected ? 'bg-blue-100' : 'hover:bg-gray-100'
          }`}
          style={{ paddingLeft: `${level * 12 + 8}px` }}
        >
          {hasChildren && (
            <button
              onClick={(e) => {
                e.stopPropagation()
                toggleExpanded(page.id)
              }}
              className="p-0.5 hover:bg-gray-200 rounded"
            >
              <ChevronRight
                size={14}
                className={`transform transition-transform ${isExpanded ? 'rotate-90' : ''}`}
              />
            </button>
          )}
          <div
            onClick={() => onSelectPage(page.id)}
            className="flex-1 flex items-center gap-2 min-w-0"
          >
            <FileText size={16} className="flex-shrink-0 text-gray-600" />
            <span className="text-sm truncate">{page.title || 'Untitled'}</span>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation()
              onDeletePage(page.id)
            }}
            className="p-1 opacity-0 group-hover:opacity-100 hover:bg-gray-200 rounded"
          >
            <Trash2 size={14} className="text-red-600" />
          </button>
        </div>
        {hasChildren && isExpanded && (
          <div>
            {getChildPages(page.id).map(child => renderPage(child, level + 1))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="h-full bg-gray-50 border-r border-gray-200 flex flex-col">
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-800">Workspace</h2>
          <button
            onClick={handleSignOut}
            className="p-1.5 hover:bg-gray-200 rounded"
            title="Sign out"
          >
            <LogOut size={16} />
          </button>
        </div>
        <button
          onClick={() => onCreatePage()}
          className="w-full flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={18} />
          <span className="text-sm">New Page</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {rootPages.length === 0 ? (
          <div className="text-center py-8 text-gray-500 text-sm">
            No pages yet. Create your first page!
          </div>
        ) : (
          <div className="space-y-0.5">
            {rootPages.map(page => renderPage(page))}
          </div>
        )}
      </div>

      <div className="p-4 border-t border-gray-200 text-xs text-gray-600">
        {user.email}
      </div>
    </div>
  )
}

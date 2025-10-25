'use client'

import { useState, useEffect } from 'react'
import { User } from '@supabase/supabase-js'
import { supabase, Page } from '@/lib/supabase'
import { Sidebar } from '@/components/Sidebar'
import { PageEditor } from '@/components/PageEditor'
import { Menu, X } from 'lucide-react'

interface WorkspaceProps {
  user: User
}

export function Workspace({ user }: WorkspaceProps) {
  const [pages, setPages] = useState<Page[]>([])
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadPages()
  }, [])

  const loadPages = async () => {
    try {
      const { data, error } = await supabase
        .from('pages')
        .select('*')
        .order('created_at', { ascending: true })

      if (error) throw error
      setPages(data || [])

      if (data && data.length > 0 && !selectedPageId) {
        setSelectedPageId(data[0].id)
      }
    } catch (error) {
      console.error('Error loading pages:', error)
    } finally {
      setLoading(false)
    }
  }

  const createPage = async (parentId: string | null = null) => {
    try {
      const { data, error } = await supabase
        .from('pages')
        .insert([
          {
            title: 'Untitled',
            parent_id: parentId,
            user_id: user.id,
          },
        ])
        .select()
        .single()

      if (error) throw error
      if (data) {
        setPages([...pages, data])
        setSelectedPageId(data.id)
      }
    } catch (error) {
      console.error('Error creating page:', error)
    }
  }

  const deletePage = async (pageId: string) => {
    try {
      const { error } = await supabase
        .from('pages')
        .delete()
        .eq('id', pageId)

      if (error) throw error

      setPages(pages.filter(p => p.id !== pageId))
      if (selectedPageId === pageId) {
        setSelectedPageId(pages.find(p => p.id !== pageId)?.id || null)
      }
    } catch (error) {
      console.error('Error deleting page:', error)
    }
  }

  const updatePageTitle = async (pageId: string, title: string) => {
    try {
      const { error } = await supabase
        .from('pages')
        .update({ title })
        .eq('id', pageId)

      if (error) throw error

      setPages(pages.map(p => p.id === pageId ? { ...p, title } : p))
    } catch (error) {
      console.error('Error updating page title:', error)
    }
  }

  const selectedPage = pages.find(p => p.id === selectedPageId)

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-600">Loading workspace...</div>
      </div>
    )
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Mobile menu button */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="fixed top-4 left-4 z-50 p-2 bg-white rounded-lg shadow-md lg:hidden"
      >
        {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} fixed lg:static lg:translate-x-0 inset-y-0 left-0 z-40 w-64 transition-transform duration-300 ease-in-out`}>
        <Sidebar
          pages={pages}
          selectedPageId={selectedPageId}
          onSelectPage={setSelectedPageId}
          onCreatePage={createPage}
          onDeletePage={deletePage}
          user={user}
        />
      </div>

      {/* Main content */}
      <div className="flex-1 overflow-hidden">
        {selectedPage ? (
          <PageEditor
            page={selectedPage}
            onUpdateTitle={updatePageTitle}
          />
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <p className="text-gray-500 mb-4">No page selected</p>
              <button
                onClick={() => createPage()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Create your first page
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

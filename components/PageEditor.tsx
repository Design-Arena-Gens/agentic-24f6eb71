'use client'

import { useState, useEffect, useCallback } from 'react'
import { Page, Block, supabase } from '@/lib/supabase'
import { Editor } from '@/components/Editor'
import { debounce } from '@/lib/utils'

interface PageEditorProps {
  page: Page
  onUpdateTitle: (pageId: string, title: string) => void
}

export function PageEditor({ page, onUpdateTitle }: PageEditorProps) {
  const [title, setTitle] = useState(page.title)
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setTitle(page.title)
    loadContent()
  }, [page.id])

  const loadContent = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('blocks')
        .select('*')
        .eq('page_id', page.id)
        .order('order', { ascending: true })
        .limit(1)
        .single()

      if (error && error.code !== 'PGRST116') {
        throw error
      }

      setContent(data?.content?.html || '')
    } catch (error) {
      console.error('Error loading content:', error)
    } finally {
      setLoading(false)
    }
  }

  const debouncedSaveTitle = useCallback(
    debounce((newTitle: string) => {
      onUpdateTitle(page.id, newTitle)
    }, 500),
    [page.id, onUpdateTitle]
  )

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = e.target.value
    setTitle(newTitle)
    debouncedSaveTitle(newTitle)
  }

  const debouncedSaveContent = useCallback(
    debounce(async (newContent: string) => {
      try {
        const { data: existingBlock } = await supabase
          .from('blocks')
          .select('id')
          .eq('page_id', page.id)
          .limit(1)
          .single()

        if (existingBlock) {
          await supabase
            .from('blocks')
            .update({
              content: { html: newContent },
              updated_at: new Date().toISOString(),
            })
            .eq('id', existingBlock.id)
        } else {
          await supabase
            .from('blocks')
            .insert({
              page_id: page.id,
              type: 'editor',
              content: { html: newContent },
              order: 0,
            })
        }
      } catch (error) {
        console.error('Error saving content:', error)
      }
    }, 1000),
    [page.id]
  )

  const handleContentChange = (newContent: string) => {
    setContent(newContent)
    debouncedSaveContent(newContent)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-gray-600">Loading page...</div>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-4xl mx-auto p-8">
        <input
          type="text"
          value={title}
          onChange={handleTitleChange}
          className="w-full text-4xl font-bold border-none outline-none mb-4 placeholder-gray-300"
          placeholder="Untitled"
        />
        <Editor
          content={content}
          onChange={handleContentChange}
          placeholder="Start writing..."
        />
      </div>
    </div>
  )
}

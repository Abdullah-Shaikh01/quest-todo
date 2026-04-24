'use client'

import { DragDropContext, Draggable, Droppable, DropResult } from '@hello-pangea/dnd'
import { TaskCard } from './TaskCard'
import type { Task } from '@/types'

interface TaskListProps {
  tasks: Task[]
  onComplete: (task: Task) => Promise<void>
  onUndo?: (task: Task) => Promise<void>
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
  onStatusChange: (task: Task, status: Task['status']) => void
  onReorder: (tasks: Task[]) => void
  completingTaskIds?: string[]
}

export function TaskList({
  tasks,
  onComplete,
  onUndo,
  onEdit,
  onDelete,
  onStatusChange,
  onReorder,
  completingTaskIds = [],
}: TaskListProps) {
  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return
    if (result.destination.index === result.source.index) return

    const reordered = Array.from(tasks)
    const [removed] = reordered.splice(result.source.index, 1)
    reordered.splice(result.destination.index, 0, removed)
    onReorder(reordered)
  }

  if (tasks.length === 0) {
    return (
      <div className="text-center py-16 space-y-3">
        <p className="text-5xl">⚔️</p>
        <p className="font-display font-bold text-white">No active quests</p>
        <p className="text-sm text-slate-500">Add your first quest to start earning XP</p>
      </div>
    )
  }

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <Droppable droppableId="tasks">
        {provided => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className="space-y-2"
          >
            {tasks.map((task, index) => (
              <Draggable key={task.id} draggableId={task.id} index={index}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                  >
                    <TaskCard
                      task={task}
                      onComplete={onComplete}
                      onUndo={onUndo}
                      onEdit={onEdit}
                      onDelete={onDelete}
                      onStatusChange={onStatusChange}
                      dragHandleProps={provided.dragHandleProps ?? undefined}
                      isDragging={snapshot.isDragging}
                      isCompleting={completingTaskIds.includes(task.id)}
                    />
                  </div>
                )}
              </Draggable>
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </DragDropContext>
  )
}

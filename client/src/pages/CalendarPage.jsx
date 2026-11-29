import { useState, useRef, useEffect } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Filter,
  Plus,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Flag,
  Target,
  List,
  Grid3X3,
  CalendarDays,
  CalendarRange,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useQuickAdd } from '../context/QuickAddContext.jsx';
import { calendarApi, categoryApi, taskApi, goalApi } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import DigitalCountdown from '../components/DigitalCountdown.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { PriorityBadge } from '../components/ui/Bits.jsx';

export default function CalendarPage() {
  const { user } = useAuth();
  const { openQuickAdd, version } = useQuickAdd();
  const calendarRef = useRef(null);

  const [currentView, setCurrentView] = useState('dayGridMonth');
  const [title, setTitle] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('');
  const [selectedType, setSelectedType] = useState('all');

  // Selected item modal state
  const [activeItem, setActiveItem] = useState(null);
  // Selected date agenda modal state
  const [selectedDate, setSelectedDate] = useState(null);

  const tz = user.timezone;

  // Fetch categories for filtering
  const { data: catData } = useAsync(() => categoryApi.list(), []);
  const categories = catData?.categories || [];

  // Fetch calendar feed
  const [feedItems, setFeedItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadFeed = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (selectedCategory) qs.set('category_id', selectedCategory);
      if (selectedPriority) qs.set('priority', selectedPriority);
      const res = await calendarApi.feed(qs.toString() ? `?${qs.toString()}` : '');
      setFeedItems(res.items || []);
    } catch (err) {
      console.error('Failed to load calendar items:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeed();
  }, [selectedCategory, selectedPriority, version]);

  const handleDatesSet = (dateInfo) => {
    setTitle(dateInfo.view.title);
  };

  const changeView = (viewName) => {
    setCurrentView(viewName);
    const api = calendarRef.current?.getApi();
    if (api) api.changeView(viewName);
  };

  const handlePrev = () => calendarRef.current?.getApi()?.prev();
  const handleNext = () => calendarRef.current?.getApi()?.next();
  const handleToday = () => calendarRef.current?.getApi()?.today();

  // Filter items by type on client side if needed
  const filteredEvents = feedItems
    .filter((item) => {
      if (selectedType !== 'all' && item.type !== selectedType) return false;
      return true;
    })
    .map((item) => {
      return {
        id: item.id,
        title: item.title,
        start: item.start,
        end: item.end,
        allDay: item.allDay,
        backgroundColor: item.categoryColor || '#6366f1',
        borderColor: item.categoryColor || '#6366f1',
        textColor: '#ffffff',
        extendedProps: item,
      };
    });

  // Drag and drop reschedule handler
  const handleEventDrop = async (info) => {
    const item = info.event.extendedProps;
    const newStart = info.event.start?.toISOString();
    const newEnd = info.event.end ? info.event.end.toISOString() : newStart;

    try {
      await calendarApi.reschedule({
        type: item.type,
        id: item.rawId,
        start: newStart,
        end: newEnd,
      });
      loadFeed();
    } catch (err) {
      info.revert();
      alert('Could not reschedule: ' + err.message);
    }
  };

  // Event click
  const handleEventClick = (info) => {
    setActiveItem(info.event.extendedProps);
  };

  // Date cell click -> quick add on that date or open day agenda
  const handleDateClick = (info) => {
    const itemsOnDate = feedItems.filter((i) => {
      const d = new Date(i.start).toISOString().split('T')[0];
      return d === info.dateStr;
    });

    if (itemsOnDate.length > 0) {
      setSelectedDate({ dateStr: info.dateStr, items: itemsOnDate });
    } else {
      openQuickAdd('task', { due_at: `${info.dateStr}T10:00` });
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Header & Navigation */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{title || 'Calendar'}</h1>
            {loading && <span className="inline-block h-2 w-2 animate-ping rounded-full bg-brand" />}
          </div>
          <p className="text-xs text-muted sm:text-sm">Manage tasks, deadlines, milestones, and events in one unified interactive timeline.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Month / Week / Day View Switchers */}
          <div className="flex rounded-xl bg-surface p-1 shadow-card ring-1 ring-line">
            <button
              onClick={() => changeView('dayGridMonth')}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                currentView === 'dayGridMonth' ? 'bg-brand text-white dark:text-bg' : 'text-muted hover:text-ink'
              }`}
            >
              Month
            </button>
            <button
              onClick={() => changeView('timeGridWeek')}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                currentView === 'timeGridWeek' ? 'bg-brand text-white dark:text-bg' : 'text-muted hover:text-ink'
              }`}
            >
              Week
            </button>
            <button
              onClick={() => changeView('timeGridDay')}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                currentView === 'timeGridDay' ? 'bg-brand text-white dark:text-bg' : 'text-muted hover:text-ink'
              }`}
            >
              Day
            </button>
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center gap-1 rounded-xl bg-surface p-1 shadow-card ring-1 ring-line">
            <button onClick={handlePrev} className="btn-ghost h-7 w-7 !min-h-0 !p-0" aria-label="Previous">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button onClick={handleToday} className="px-2 py-1 text-xs font-medium text-muted hover:text-ink">
              Today
            </button>
            <button onClick={handleNext} className="btn-ghost h-7 w-7 !min-h-0 !p-0" aria-label="Next">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button onClick={() => openQuickAdd('event')} className="btn-primary">
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Add Event</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-surface p-3 shadow-card ring-1 ring-line">
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-muted" />
          <span className="text-xs font-medium text-muted">Filters:</span>

          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="input !h-8 !py-0 !text-xs !w-auto"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Priority Filter */}
          <select
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
            className="input !h-8 !py-0 !text-xs !w-auto"
          >
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>

          {/* Type Filter */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="input !h-8 !py-0 !text-xs !w-auto"
          >
            <option value="all">All Types</option>
            <option value="goal">🎯 Goals</option>
            <option value="task">✓ Tasks</option>
            <option value="milestone">🚩 Milestones</option>
            <option value="event">📅 Events</option>
          </select>
        </div>

        {/* Legend */}
        <div className="hidden items-center gap-3 text-xs text-muted md:flex">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-indigo-500" /> Goal</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Task</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-500" /> Milestone</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-blue-500" /> Event</span>
        </div>
      </div>

      {/* Calendar Canvas */}
      <div className="calendar-container card p-2 sm:p-4">
        <FullCalendar
          ref={calendarRef}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView={currentView}
          headerToolbar={false}
          editable={true}
          selectable={true}
          droppable={true}
          eventDrop={handleEventDrop}
          eventClick={handleEventClick}
          dateClick={handleDateClick}
          datesSet={handleDatesSet}
          events={filteredEvents}
          height="auto"
          dayMaxEvents={3}
          eventTimeFormat={{
            hour: '2-digit',
            minute: '2-digit',
            meridiem: 'short',
          }}
        />
      </div>

      {/* Event / Goal / Task Detail Modal */}
      {activeItem && (
        <Modal open={true} onClose={() => setActiveItem(null)} title={activeItem.title}>
          <div className="space-y-4">
            {/* If goal or milestone, show Digital Countdown! */}
            {(activeItem.type === 'goal' || activeItem.type === 'milestone') && (
              <div className="my-2">
                <DigitalCountdown
                  deadline={activeItem.start}
                  completed={activeItem.completed}
                  size="md"
                  timeZone={tz}
                />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
                style={{ backgroundColor: activeItem.categoryColor || '#6366f1' }}
              >
                {activeItem.categoryName}
              </span>
              <PriorityBadge priority={activeItem.priority} />
              <span className="rounded-full bg-subtle px-2.5 py-0.5 text-xs font-medium text-muted capitalize">
                {activeItem.type}
              </span>
              {activeItem.completed && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                </span>
              )}
            </div>

            {activeItem.description && (
              <p className="text-sm text-ink leading-relaxed">{activeItem.description}</p>
            )}

            <div className="rounded-xl bg-subtle p-3 text-xs text-muted space-y-1">
              <div className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-brand" />
                <span>Scheduled: {new Date(activeItem.start).toLocaleString()}</span>
              </div>
              {activeItem.progress !== undefined && (
                <div>Progress: {activeItem.progress}%</div>
              )}
            </div>

            <div className="flex justify-between items-center pt-2">
              <button
                className="btn-ghost text-xs text-muted"
                onClick={() => setActiveItem(null)}
              >
                Close
              </button>

              {activeItem.type === 'task' && !activeItem.completed && (
                <button
                  className="btn-primary text-xs"
                  onClick={async () => {
                    await taskApi.update(activeItem.rawId, { status: 'completed' });
                    setActiveItem(null);
                    loadFeed();
                  }}
                >
                  <CheckCircle2 className="h-4 w-4" /> Mark Task Done
                </button>
              )}

              {activeItem.type === 'goal' && !activeItem.completed && (
                <button
                  className="btn-primary text-xs"
                  onClick={async () => {
                    await goalApi.update(activeItem.rawId, { status: 'completed' });
                    setActiveItem(null);
                    loadFeed();
                  }}
                >
                  <CheckCircle2 className="h-4 w-4" /> Mark Goal Done
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* Date Agenda Modal (when clicking a date with scheduled activities) */}
      {selectedDate && (
        <Modal
          open={true}
          onClose={() => setSelectedDate(null)}
          title={`Agenda: ${selectedDate.dateStr}`}
        >
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <p className="text-xs text-muted">
                {selectedDate.items.length} item{selectedDate.items.length > 1 ? 's' : ''} scheduled
              </p>
              <button
                className="btn-primary !h-7 !px-2.5 !text-xs"
                onClick={() => {
                  const d = selectedDate.dateStr;
                  setSelectedDate(null);
                  openQuickAdd('task', { due_at: `${d}T10:00` });
                }}
              >
                <Plus className="h-3.5 w-3.5" /> Add Task
              </button>
            </div>

            <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
              {selectedDate.items.map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    setSelectedDate(null);
                    setActiveItem(item);
                  }}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-line bg-surface p-2.5 hover:border-brand transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.categoryColor || '#6366f1' }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-ink">{item.title}</p>
                      <p className="text-[10px] text-muted capitalize">{item.type} · {new Date(item.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                  </div>
                  <PriorityBadge priority={item.priority} />
                </div>
              ))}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

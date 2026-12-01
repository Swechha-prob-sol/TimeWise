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
import { PriorityBadge } from '../components/ui/Bits.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { extractDateOnly, formatDateOnly } from '../utils/time.js';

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
  // Inline selected-date agenda below calendar (defaults to today)
  const [agendaDateStr, setAgendaDateStr] = useState(() => extractDateOnly(new Date().toISOString(), tz));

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

  // Cherry Blossom type-based colours
  const TYPE_COLORS = {
    goal:      { bg: '#fb7185', border: '#f43f5e' }, // Cherry blossom pink
    task:      { bg: '#34d399', border: '#10b981' }, // Mint green
    milestone: { bg: '#fbbf24', border: '#f59e0b' }, // Peach/amber
    event:     { bg: '#38bdf8', border: '#0ea5e9' }, // Baby blue
  };

  // Filter items by type on client side if needed
  const filteredEvents = feedItems
    .filter((item) => {
      if (selectedType !== 'all' && item.type !== selectedType) return false;
      return true;
    })
    .map((item) => {
      const colors = TYPE_COLORS[item.type] || { bg: '#fb7185', border: '#f43f5e' };
      return {
        id: item.id,
        title: item.title,
        start: item.start,
        end: item.end,
        allDay: item.allDay,
        backgroundColor: colors.bg,
        borderColor: colors.border,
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

  // Helper to get items for a given YYYY-MM-DD date string (including multi-day ranges)
  const getItemsForDate = (dateStr) =>
    feedItems.filter((i) => {
      if (selectedType !== 'all' && i.type !== selectedType) return false;
      const startYmd = extractDateOnly(i.start, tz);
      if (!startYmd) return false;
      if (i.allDay && i.end) {
        const endYmd = extractDateOnly(i.end, tz);
        if (endYmd > startYmd) {
          return dateStr >= startYmd && dateStr < endYmd;
        }
      }
      return startYmd === dateStr;
    });

  const agendaItems = agendaDateStr ? getItemsForDate(agendaDateStr) : [];

  // Date cell click -> update inline agenda below calendar (and open modal on desktop if items exist)
  const handleDateClick = (info) => {
    setAgendaDateStr(info.dateStr);
    const itemsOnDate = getItemsForDate(info.dateStr);

    if (window.innerWidth >= 768) {
      if (itemsOnDate.length > 0) {
        setSelectedDate({ dateStr: info.dateStr, items: itemsOnDate });
      } else {
        openQuickAdd('task', { due_at: `${info.dateStr}T10:00` });
      }
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Top Header & Navigation */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="bg-gradient-to-r from-rose-500 via-pink-500 to-rose-400 bg-clip-text text-xl font-bold tracking-tight text-transparent sm:text-2xl">
              {title || 'Calendar'}
            </h1>
            {loading && <span className="inline-block h-2 w-2 animate-ping rounded-full bg-rose-400" />}
          </div>
          <p className="mt-0.5 text-xs font-medium text-muted sm:text-sm">
            Manage tasks, deadlines, milestones, and events in one unified interactive timeline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Month / Week / Day View Switchers */}
          <div className="flex rounded-2xl bg-surface p-1 shadow-neu">
            <button
              onClick={() => changeView('dayGridMonth')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                currentView === 'dayGridMonth'
                  ? 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Month
            </button>
            <button
              onClick={() => changeView('timeGridWeek')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                currentView === 'timeGridWeek'
                  ? 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Week
            </button>
            <button
              onClick={() => changeView('timeGridDay')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                currentView === 'timeGridDay'
                  ? 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Day
            </button>
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center gap-1 rounded-2xl bg-surface p-1 shadow-neu">
            <button onClick={handlePrev} className="btn-ghost !min-h-[38px] !w-9 !p-0" aria-label="Previous">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button onClick={handleToday} className="min-h-[38px] px-2.5 py-1 text-xs font-bold text-muted hover:text-ink">
              Today
            </button>
            <button onClick={handleNext} className="btn-ghost !min-h-[38px] !w-9 !p-0" aria-label="Next">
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
      <div className="clay-card flex flex-col gap-2.5 p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-3.5">
        <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-3 sm:flex sm:flex-wrap sm:items-center">
          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="input !min-h-[40px] !py-0 !text-xs w-full sm:!w-auto"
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
            className="input !min-h-[40px] !py-0 !text-xs w-full sm:!w-auto"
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
            className="input !min-h-[40px] !py-0 !text-xs w-full sm:!w-auto"
          >
            <option value="all">All Types</option>
            <option value="goal">🎯 Goals</option>
            <option value="task">✓ Tasks</option>
            <option value="milestone">🚩 Milestones</option>
            <option value="event">📅 Events</option>
          </select>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] sm:text-xs font-medium text-muted">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-rose-400" /> Goal</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Task</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Milestone</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> Event</span>
        </div>
      </div>

      {/* Calendar Canvas */}
      <div className="calendar-container clay-card overflow-hidden p-2 sm:p-5">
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
          dayMaxEvents={2}
          eventTimeFormat={{
            hour: '2-digit',
            minute: '2-digit',
            meridiem: 'short',
          }}
        />
      </div>

      {/* Selected-Date Agenda Panel (always visible below calendar for effortless mobile tapping) */}
      <div className="clay-card p-3.5 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-ink">
              🌸 Agenda · {agendaDateStr ? formatDateOnly(agendaDateStr) : 'Today'}
            </h2>
            <p className="text-[11px] text-muted">
              {agendaItems.length === 0
                ? 'Tap any date on the calendar to inspect or add items.'
                : `${agendaItems.length} item${agendaItems.length > 1 ? 's' : ''} scheduled`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openQuickAdd('smart')}
            className="btn-primary !min-h-[38px] !px-3 !text-xs shrink-0"
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        </div>

        {agendaItems.length > 0 && (
          <div className="space-y-2">
            {agendaItems.map((item) => {
              const colors = TYPE_COLORS[item.type] || { bg: '#fb7185' };
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveItem(item)}
                  className="clay-card-interactive flex w-full items-center justify-between gap-2.5 p-3 text-left transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: colors.bg }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs sm:text-sm font-semibold text-ink">{item.title}</p>
                      <p className="text-[11px] text-muted capitalize">
                        {item.type} ·{' '}
                        {item.allDay
                          ? 'Full Day'
                          : new Date(item.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                  <PriorityBadge priority={item.priority} />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Event / Goal / Task Detail Modal */}
      {activeItem && (
        <Modal open={true} onClose={() => setActiveItem(null)} title={activeItem.title}>
          <div className="space-y-4">
            {/* If goal or milestone, show Digital Countdown! */}
            {(activeItem.type === 'goal' || activeItem.type === 'milestone') && (
              <div className="my-2">
                <DigitalCountdown
                  deadline={activeItem.countdownDeadline || activeItem.start}
                  completed={activeItem.completed}
                  size="md"
                  timeZone={tz}
                />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold text-white shadow-sm"
                style={{ backgroundColor: activeItem.categoryColor || '#fb7185' }}
              >
                {activeItem.categoryName}
              </span>
              <PriorityBadge priority={activeItem.priority} />
              <span className="rounded-full bg-subtle px-2.5 py-0.5 text-xs font-semibold text-muted capitalize">
                {activeItem.type}
              </span>
              {activeItem.completed && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                </span>
              )}
            </div>

            {activeItem.description && (
              <p className="text-sm text-ink leading-relaxed">{activeItem.description}</p>
            )}

            <div className="rounded-2xl border border-line/60 bg-subtle/50 p-3.5 text-xs text-muted space-y-1">
              <div className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-rose-400" />
                <span className="font-medium">
                  Scheduled:{' '}
                  {activeItem.allDay
                    ? formatDateOnly(extractDateOnly(activeItem.start, tz))
                    : new Date(activeItem.start).toLocaleString()}
                </span>
              </div>
              {activeItem.progress !== undefined && (
                <div className="font-medium">Progress: {activeItem.progress}%</div>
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
              <p className="text-xs font-medium text-muted">
                {selectedDate.items.length} item{selectedDate.items.length > 1 ? 's' : ''} scheduled
              </p>
              <button
                className="btn-primary !min-h-[30px] !px-2.5 !text-xs"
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
                  className="clay-card-interactive flex cursor-pointer items-center justify-between p-3 transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.categoryColor || '#fb7185' }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-ink">{item.title}</p>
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

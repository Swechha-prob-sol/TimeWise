import { createApp } from './src/app.js';
import { pool } from './src/db/pool.js';
import * as authService from './src/services/authService.js';
import * as categoryModel from './src/models/categoryModel.js';
import * as goalModel from './src/models/goalModel.js';
import * as milestoneModel from './src/models/milestoneModel.js';
import * as taskModel from './src/models/taskModel.js';
import * as eventModel from './src/models/eventModel.js';
import * as noteModel from './src/models/noteModel.js';
import * as reminderModel from './src/models/reminderModel.js';
import * as notificationModel from './src/models/notificationModel.js';
import { getAnalytics } from './src/services/analyticsService.js';
import { checkAndDispatchReminders } from './src/services/reminderService.js';
import { getDashboard } from './src/services/dashboardService.js';

async function runTests() {
  console.log('=== STARTING TIMEWISE FULL-STACK VERIFICATION ===');

  // 1. Create / reset test user
  const email = 'alex.chen@timewise.local';
  await pool.query('DELETE FROM users WHERE email = $1', [email]);

  const user = await authService.register({
    email,
    name: 'Alex Chen',
    password: 'Password123!',
    timezone: 'Asia/Kolkata',
  });
  console.log('✓ User registered successfully: id =', user.id, 'timezone =', user.timezone);

  // 2. Verify default categories
  const categories = await categoryModel.list(user.id);
  console.log('✓ Seeded categories count:', categories.length);
  if (categories.length < 8) throw new Error('Expected at least 8 default categories');
  const projectCat = categories.find((c) => c.name === 'Projects');
  const codingCat = categories.find((c) => c.name === 'Coding & DSA');

  // 3. Create Goal
  const deadline = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
  const goal = await goalModel.create(user.id, {
    title: 'Complete Fraud Detection ML Project',
    description: 'End-to-end XGBoost and PyTorch neural network for real-time transaction fraud scoring.',
    category_id: projectCat.id,
    priority: 'critical',
    deadline_at: deadline,
    notes: 'Focus on precision-recall AUC over simple accuracy. Balance dataset using SMOTE.',
    auto_progress: true,
    pinned: true,
  });
  console.log('✓ Goal created: id =', goal.id, 'title =', goal.title);

  // 4. Create Milestones
  const m1 = await milestoneModel.create(user.id, {
    goal_id: goal.id,
    title: 'Dataset Ingestion and Preprocessing',
    description: 'Clean missing values, handle categorical features, SMOTE oversampling.',
    deadline_at: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
    position: 1,
  });

  const m2 = await milestoneModel.create(user.id, {
    goal_id: goal.id,
    title: 'Model Training and Hyperparameter Tuning',
    description: 'Train XGBoost and evaluate PR-AUC curves.',
    deadline_at: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    position: 2,
  });

  const m3 = await milestoneModel.create(user.id, {
    goal_id: goal.id,
    title: 'FastAPI Backend Integration and Benchmark',
    description: 'Serve inference endpoint with sub-20ms latency.',
    deadline_at: deadline,
    position: 3,
  });
  console.log('✓ 3 Milestones created for goal');

  // 5. Complete Milestone 1 and check auto progress
  await milestoneModel.update(user.id, m1.id, { completed: true });
  const updatedGoal = await goalModel.get(user.id, goal.id);
  console.log('✓ Completed Milestone 1. Goal auto-progress recalculated:', updatedGoal.progress + '%');
  if (updatedGoal.progress !== 33) throw new Error(`Expected progress 33%, got ${updatedGoal.progress}%`);

  // 6. Create Daily Tasks
  const todayDue = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
  const t1 = await taskModel.create(user.id, {
    title: 'Solve 3 Dynamic Programming problems on LeetCode',
    category_id: codingCat.id,
    priority: 'high',
    due_at: todayDue,
    notes: 'Coin Change, Longest Increasing Subsequence, Word Break.',
  });

  const t2 = await taskModel.create(user.id, {
    title: 'Review System Design Primer & Cache Invalidation',
    category_id: codingCat.id,
    priority: 'medium',
    due_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    recurrence_type: 'daily',
  });
  console.log('✓ Created 2 daily tasks');

  // 7. Complete Task 1 and check productivity records & streak
  await taskModel.update(user.id, t1.id, { status: 'completed' });
  console.log('✓ Marked Task 1 completed');

  // 8. Create Calendar Event
  const event = await eventModel.create(user.id, {
    title: 'Weekly Sprint Review & Demo',
    description: 'Demonstrate milestone progress to team.',
    start_at: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
    end_at: new Date(Date.now() + 49 * 60 * 60 * 1000).toISOString(),
    priority: 'high',
    category_id: projectCat.id,
  });
  console.log('✓ Created Calendar Event:', event.title);

  // 9. Reschedule Task 2 via calendar
  const rescheduledTime = new Date(Date.now() + 30 * 60 * 60 * 1000).toISOString();
  await taskModel.update(user.id, t2.id, { due_at: rescheduledTime });
  const updatedT2 = await taskModel.get(user.id, t2.id);
  console.log('✓ Rescheduled Task 2 to:', updatedT2.due_at);

  // 10. Notes & Goal Association
  const note = await noteModel.create(user.id, {
    title: 'Model Evaluation Metrics Note',
    body: 'Remember to use Precision-Recall AUC alongside ROC-AUC due to extreme fraud class imbalance (0.17%).',
    goal_id: goal.id,
    pinned: true,
  });
  console.log('✓ Created Note linked to Goal:', note.title);

  // 11. Reminders & Dispatch
  const reminder = await reminderModel.create(user.id, {
    target_type: 'goal',
    target_id: goal.id,
    offset_minutes: 60,
    remind_at: new Date(Date.now() - 1000).toISOString(), // set in the past so it triggers immediately
  });
  console.log('✓ Created Reminder for goal');

  await checkAndDispatchReminders();
  const notifications = await notificationModel.list(user.id, 10);
  console.log('✓ Reminder dispatcher processed. Total notifications generated:', notifications.length);
  if (notifications.length === 0) throw new Error('Expected at least 1 notification generated');

  // 12. Dashboard & Analytics Telemetry
  const dashboard = await getDashboard(user);
  console.log('✓ Dashboard summary loaded: Total goals =', dashboard.goals.total, 'Today tasks =', dashboard.todayTasks.length);

  const analytics = await getAnalytics(user);
  console.log('✓ Analytics telemetry generated:');
  console.log('   - Goals total:', analytics.goals.total, '| On-time rate:', analytics.goals.on_time_rate + '%');
  console.log('   - Tasks total:', analytics.tasks.total, '| Completion rate:', analytics.tasks.completion_rate + '%');
  console.log('   - Current streak:', analytics.streaks.current, 'day(s) | Longest:', analytics.streaks.longest, 'day(s)');
  console.log('   - Heatmap days generated:', analytics.heatmap.length);
  console.log('   - Weekly velocity periods:', analytics.weekly.length);
  console.log('   - Daily accountability records:', analytics.dailyRecords.length);

  console.log('\n=== ALL END-TO-END VERIFICATION CHECKS PASSED! ===');
  process.exit(0);
}

runTests().catch((err) => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});

<script lang="ts">
  import { balance } from '$lib/stores/game';
  import type { ComponentType } from 'svelte';
  import Check from 'phosphor-svelte/lib/Check';
  import GlobeHemisphereWest from 'phosphor-svelte/lib/GlobeHemisphereWest';
  import TelegramLogo from 'phosphor-svelte/lib/TelegramLogo';
  import BookOpen from 'phosphor-svelte/lib/BookOpen';
  import TwitterLogo from 'phosphor-svelte/lib/TwitterLogo';
  import { onDestroy } from 'svelte';

  interface Task {
    id: string;
    title: string;
    description: string;
    reward: number;
    icon: ComponentType;
    link: string;
    verifying?: boolean;
    completed: boolean;
  }

  let tasks = $state<Task[]>([
    {
      id: 'visit-website',
      title: 'Visit Our Website',
      description: 'Check out our official website',
      reward: 100,
      icon: GlobeHemisphereWest,
      link: 'https://example.com',
      verifying: false,
      completed: false,
    },
    {
      id: 'join-telegram',
      title: 'Join Telegram Channel',
      description: 'Join our community on Telegram',
      reward: 150,
      icon: TelegramLogo,
      link: 'https://t.me/example',
      verifying: false,
      completed: false,
    },
    {
      id: 'follow-twitter',
      title: 'Follow on Twitter',
      description: 'Follow us for updates',
      reward: 100,
      icon: TwitterLogo,
      link: 'https://twitter.com/example',
      verifying: false,
      completed: false,
    },
    {
      id: 'read-docs',
      title: 'Read Documentation',
      description: 'Learn how to play the game',
      reward: 50,
      icon: BookOpen,
      link: 'https://example.com/docs',
      verifying: false,
      completed: false,
    },
  ]);

  let completeTaskTimeoutId: NodeJS.Timeout | null = null;

  const loadCompletedTasks = () => {
    const stored = localStorage.getItem('plinko_completed_tasks');
    if (stored) {
      const completedIds = JSON.parse(stored);
      tasks = tasks.map((task) => ({
        ...task,
        completed: completedIds.includes(task.id),
      }));
    }
  };

  const saveCompletedTask = (taskId: string) => {
    const stored = localStorage.getItem('plinko_completed_tasks');
    const completedIds = stored ? JSON.parse(stored) : [];
    if (!completedIds.includes(taskId)) {
      completedIds.push(taskId);
      localStorage.setItem('plinko_completed_tasks', JSON.stringify(completedIds));
    }
  };

  const completeTask = (task: Task) => {
    if (!task.completed) {
      // Open link in new tab
      window.open(task.link, '_blank');

      task.verifying = true;
      // Mark as completed after a short delay
      completeTaskTimeoutId = setTimeout(() => {
        tasks = tasks.map((t) => (t.id === task.id ? { ...t, completed: true } : t));
        $balance += task.reward;
        saveCompletedTask(task.id);
        task.verifying = false;
      }, 15000); // 15 seconds delay
    }
  };

  onDestroy(() => {
    if (completeTaskTimeoutId) {
      clearTimeout(completeTaskTimeoutId);
    }
  });

  const clearCompletedTasks = () => {
    localStorage.removeItem('plinko_completed_tasks');
    tasks = tasks.map((task) => ({ ...task, completed: false }));
  };

  // Load completed tasks on mount
  if (typeof window !== 'undefined') {
    loadCompletedTasks();
  }
</script>

<div
  class="rounded-lg border border-blue-700/30 bg-gradient-to-br from-blue-900/50 to-blue-950/50 p-4 backdrop-blur-sm"
>
  <div class="mb-4">
    <h2 class="text-xl font-bold text-white">Daily Tasks</h2>
    <p class="text-sm text-blue-300">Complete tasks to earn balance</p>
    <button
      onclick={clearCompletedTasks}
      class="mt-2 text-xs text-blue-400 underline hover:text-blue-200"
    >
      Clear Completed Tasks
    </button>
  </div>

  <div class="space-y-3">
    {#each tasks as task}
      <button
        onclick={() => completeTask(task)}
        disabled={task.completed || task.verifying}
        class="w-full rounded-lg border border-blue-800/40 bg-blue-950/60 p-3 text-left transition hover:bg-blue-950/80 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <div class="flex items-start gap-3">
          <div class="flex-shrink-0">
            <div class="flex size-10 items-center justify-center rounded-lg bg-blue-900/50">
              <task.icon class="size-5 text-blue-400" weight="fill" />
            </div>
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex items-start justify-between gap-2">
              <div>
                <h3 class="font-semibold text-white">{task.title}</h3>
                <p class="text-sm text-blue-300">{task.description}</p>
              </div>
              {#if task.completed}
                <div class="flex-shrink-0 rounded-full bg-emerald-600 p-1">
                  <Check class="size-4 text-white" weight="bold" />
                </div>
              {:else if task.verifying}
                <div class="flex-shrink-0 text-right">
                  <span class="text-sm text-blue-300 italic">Verifying...</span>
                </div>
              {:else}
                <div class="flex-shrink-0 text-right">
                  <span class="font-bold text-emerald-400">+${task.reward}</span>
                </div>
              {/if}
            </div>
          </div>
        </div>
      </button>
    {/each}
  </div>
</div>

<script lang="ts">
  import { balance } from '$lib/stores/game';
  import Check from 'phosphor-svelte/lib/Check';
  import GlobeHemisphereWest from 'phosphor-svelte/lib/GlobeHemisphereWest';
  import TelegramLogo from 'phosphor-svelte/lib/TelegramLogo';
  import BookOpen from 'phosphor-svelte/lib/BookOpen';
  import TwitterLogo from 'phosphor-svelte/lib/TwitterLogo';
  import { onDestroy } from 'svelte';
  import taskSideBorder from '$lib/assets/task-side-border.png';
  import taskTopBorder from '$lib/assets/task-top-border.png';
  import { isTaskListOpen } from '$lib/stores/layout';
  import multiplyIcon from '$lib/assets/multiply.svg';
  import browserIcon from '$lib/assets/browser-icon.svg';
  import telegramIcon from '$lib/assets/telegram-icon.svg';
  import xIcon from '$lib/assets/x-icon.svg';
  import docsIcon from '$lib/assets/docs-icon.svg';
  import tickIcon from '$lib/assets/tick-icon.svg';
  import taskItemBg from '$lib/assets/task-item-bg.png';
  import taskBg from '$lib/assets/plinko-bg.png';

  interface Task {
    id: string;
    title: string;
    description: string;
    reward: number;
    icon: string;
    link: string;
    verifying?: boolean;
    completed: boolean;
  }

  let tasks = $state<Task[]>([
    {
      id: 'visit-website',
      title: 'Visit Website',
      description: 'Check out our official website',
      reward: 100,
      icon: browserIcon,
      link: 'https://example.com',
      verifying: false,
      completed: false,
    },
    {
      id: 'join-telegram',
      title: 'Join Telegram',
      description: 'Join our community on Telegram',
      reward: 150,
      icon: telegramIcon,
      link: 'https://t.me/example',
      verifying: false,
      completed: false,
    },
    {
      id: 'follow-twitter',
      title: 'Follow X',
      description: 'Follow us for updates',
      reward: 100,
      icon: xIcon,
      link: 'https://twitter.com/example',
      verifying: false,
      completed: false,
    },
    {
      id: 'read-docs',
      title: 'Read Docs',
      description: 'Learn how to play the game',
      reward: 50,
      icon: docsIcon,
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

<div class="relative" style="padding: 0px 10px">
  <div
    class="flex"
    style={`background-image: url(${taskBg}); background-size: cover; background-position: center;`}
  >
    <div>
      <img src={taskSideBorder} alt="" class="pointer-events-none h-full w-auto" />
    </div>

    <div class="relative flex-1">
      <img src={taskTopBorder} alt="" class="pointer-events-none w-full" />
      <div class="relative flex-1 space-y-2" style="padding: 15px 7px;">
        {#each tasks as task}
          <button
            onclick={() => completeTask(task)}
            disabled={task.completed || task.verifying}
            class="w-full p-3 text-left disabled:cursor-not-allowed disabled:opacity-70"
            style={`background-image: url(${taskItemBg}); background-size: cover; background-position: center;`}
          >
            <div class="flex gap-3" style="align-items: center;">
              <div class="flex-shrink-0">
                <div class="flex size-10 items-center justify-center">
                  <img src={task.icon} alt="" class="size-10 text-blue-400" />
                </div>
              </div>

              <div class="min-w-0 flex-1">
                <div class="flex justify-between gap-2">
                  <div style="display: flex; align-items: center;">
                    <h3 class="task_name">{task.title}</h3>
                  </div>
                  {#if task.completed}
                    <div class="flex-shrink-0 p-1">
                      <div
                        style="padding: 2px; min-width: 80px; background: #400900; border-radius: 8px; display: flex; justify-content: center;"
                      >
                        <img src={tickIcon} alt="Completed" class="size-8" />
                      </div>
                    </div>
                  {:else if task.verifying}
                    <div class="flex-shrink-0 text-left">
                      <div
                        class="task_reward"
                        style="padding: 10px 5px; min-width: 80px; background: #400900; border-radius: 8px;"
                      >
                        <span>Verifying</span>
                      </div>
                    </div>
                  {:else}
                    <div class="flex-shrink-0 text-left">
                      <div
                        class="task_reward"
                        style="padding: 10px 5px; min-width: 80px; background: #400900; border-radius: 8px;"
                      >
                        <span>+${task.reward}</span>
                      </div>
                    </div>
                  {/if}
                </div>
              </div>
            </div>
          </button>
        {/each}
      </div>
    </div>

    <div class="flex-shrink-0">
      <img
        src={taskSideBorder}
        alt=""
        class="pointer-events-none h-full w-auto"
        style="transform: scaleX(-1);"
      />
      <div style="position: absolute; top: 25px; right: -5px; transform: translateY(-50%);">
        <button
          onclick={() => {
            $isTaskListOpen = false;
          }}
          class="size-13 flex items-center justify-center active:scale-95"
          style={`background-image: url(${multiplyIcon}); background-size: cover; background-position: center; border: none;`}
          aria-label="Side Border Button"
        >
        </button>
      </div>
    </div>
  </div>
</div>

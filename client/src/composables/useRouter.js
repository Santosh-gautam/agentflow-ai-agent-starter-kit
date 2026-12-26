import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

const VALID_VIEWS = new Set(['chat', 'playground', 'pipeline', 'api-guide']);

const parseLocation = (pathname = window.location.pathname) => {
  const clean = pathname.replace(/\/+$/, '') || '/';

  if (clean === '/' || clean === '/chat') {
    return { view: 'chat', chatId: null, path: clean === '/' ? '/chat' : clean };
  }

  const chatMatch = clean.match(/^\/chat\/([a-zA-Z0-9_-]+)$/);
  if (chatMatch) {
    return { view: 'chat', chatId: chatMatch[1], path: clean };
  }

  const segment = clean.slice(1).toLowerCase();
  if (VALID_VIEWS.has(segment)) {
    return { view: segment, chatId: null, path: `/${segment}` };
  }

  // Fallback unknown routes to /chat
  return { view: 'chat', chatId: null, path: '/chat', unknown: true };
};

export function useRouter() {
  const route = ref(parseLocation());

  const currentView = computed(() => route.value.view);
  const currentChatId = computed(() => route.value.chatId);

  const navigate = (targetPath, { replace = false } = {}) => {
    const parsed = parseLocation(targetPath);
    const nextPath = parsed.chatId ? `/chat/${parsed.chatId}` : `/${parsed.view}`;

    if (window.location.pathname !== nextPath) {
      if (replace) {
        window.history.replaceState({}, '', nextPath);
      } else {
        window.history.pushState({}, '', nextPath);
      }
    }
    route.value = { view: parsed.view, chatId: parsed.chatId, path: nextPath };
  };

  const goToView = (view, options) => {
    if (view === 'chat') {
      navigate('/chat', options);
    } else if (VALID_VIEWS.has(view)) {
      navigate(`/${view}`, options);
    } else {
      navigate('/chat', options);
    }
  };

  const goToChat = (chatId, options) => {
    if (chatId) {
      navigate(`/chat/${encodeURIComponent(chatId)}`, options);
    } else {
      navigate('/chat', options);
    }
  };

  const handlePopState = () => {
    route.value = parseLocation();
  };

  onMounted(() => {
    window.addEventListener('popstate', handlePopState);
    if (route.value.unknown || window.location.pathname === '/') {
      window.history.replaceState({}, '', route.value.path);
    }
  });

  onBeforeUnmount(() => {
    window.removeEventListener('popstate', handlePopState);
  });

  return {
    route,
    currentView,
    currentChatId,
    navigate,
    goToView,
    goToChat,
  };
}

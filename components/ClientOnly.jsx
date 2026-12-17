'use client';

import { useEffect, useState } from 'react';

/**
 * Рисует детей только в браузере (18.12.2026). Нужен на пересобранных страницах задач:
 * калькулятор одинаков на всех страницах и в статической разметке давал сотни
 * повторяющихся слов. Человек видит калькулятор как раньше, робот без скриптов видит
 * короткую замену со ссылкой на подбор
 */
export default function ClientOnly({ children, fallback = null }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready ? children : fallback;
}

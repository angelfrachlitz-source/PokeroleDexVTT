import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';

const SUCCESS_THRESHOLD = 4;

function rollDie(): number {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return (array[0] % 6) + 1;
}

function rollPool(poolSize: number, requiredSuccesses: number) {
  const effectivePool = Math.max(0, poolSize);
  const faces = Array.from({ length: effectivePool }, () => rollDie());
  const successes = faces.filter((f) => f >= SUCCESS_THRESHOLD).length;
  return {
    faces,
    poolSize: effectivePool,
    successes,
    requiredSuccesses,
    isSuccess: successes >= requiredSuccesses,
    isCriticalFail: requiredSuccesses > 0 && successes <= requiredSuccesses - 3,
    isCriticalHit: false,
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, content-type',
      },
    });
  }

  try {
    const { poolSize, requiredSuccesses = 1, label } = await req.json();
    const result = rollPool(poolSize, requiredSuccesses);

    return new Response(
      JSON.stringify({ ...result, label }),
      {
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      },
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 400 });
  }
});

import 'dotenv/config';
import express from 'express';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';
import path from 'path';
import fs from 'fs';
import { createServer } from 'node:http';
import { createServer as createViteServer } from 'vite';
import { registerYouTubeAnalysisRoute } from './server/youtubeAnalysis.js';

const app = express();
const isDev = process.argv.includes('--dev');
const port = Number(process.env.PORT || (isDev ? 3000 : 3001));
const appUrl = (process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || 'https://www.fretcheat.app').replace(/\/+$/, '');

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

const supabase =
  process.env.VITE_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
    : null;

async function authenticatedUser(req, res) {
  if (!supabase) {
    res.status(503).json({ error: 'Supabase is not configured' });
    return null;
  }
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return null;
  }
  const token = authorization.slice('Bearer '.length);
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    res.status(401).json({ error: 'Authentication required' });
    return null;
  }
  return data.user;
}

app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET || !supabase) {
    res.status(503).json({ error: 'Stripe is not configured' });
    return;
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      req.headers['stripe-signature'],
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (error) {
    res.status(400).send(`Webhook Error: ${error instanceof Error ? error.message : 'Invalid signature'}`);
    return;
  }

  try {
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const userId = session.metadata?.supabase_user_id;
      const tier = session.metadata?.tier;
      if (!userId) {
        res.json({ received: true });
        return;
      }

      const plan =
        tier === 'lifetime'
          ? 'founding_lifetime'
          : tier === 'yearly'
            ? 'pro_yearly'
            : tier === 'monthly'
              ? 'pro_monthly'
              : 'free';
      await supabase
        .from('profiles')
        .update({
          plan,
          stripe_customer_id:
            typeof session.customer === 'string'
              ? session.customer
              : session.customer?.id ?? null,
          stripe_subscription_id:
            typeof session.subscription === 'string'
              ? session.subscription
              : session.subscription?.id ?? null,
        })
        .eq('id', userId);

      if (tier === 'lifetime') {
        await supabase.rpc('decrement_founding_lifetime');
      }
    }

    if (
      event.type === 'customer.subscription.updated' ||
      event.type === 'customer.subscription.deleted'
    ) {
      const subscription = event.data.object;
      const customerId =
        typeof subscription.customer === 'string'
          ? subscription.customer
          : subscription.customer?.id;
      if (!customerId) {
        res.json({ received: true });
        return;
      }
      const { data: profile } = await supabase
        .from('profiles')
        .select('plan')
        .eq('stripe_customer_id', customerId)
        .maybeSingle();
      if (profile?.plan !== 'founding_lifetime') {
        const status = subscription.status;
        const shouldDowngrade =
          event.type === 'customer.subscription.deleted' ||
          status === 'canceled' ||
          status === 'unpaid';
        if (shouldDowngrade) {
          await supabase
            .from('profiles')
            .update({ plan: 'free', stripe_subscription_id: null })
            .eq('stripe_customer_id', customerId);
        }
      }
    }
    res.json({ received: true });
  } catch (error) {
    console.error('Stripe webhook processing failed', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

app.use(express.json({ limit: '16kb' }));
registerYouTubeAnalysisRoute(app);

app.post('/api/stripe/checkout', async (req, res) => {
  const user = await authenticatedUser(req, res);
  if (!user) return;
  if (!stripe) {
    res.status(503).json({ error: 'Stripe is not configured' });
    return;
  }

  const tier = req.body?.tier;
  if (!['monthly', 'yearly', 'lifetime'].includes(tier)) {
    res.status(400).json({ error: 'Invalid tier' });
    return;
  }

  if (tier === 'lifetime') {
    const { data: counter } = await supabase
      .from('app_counters')
      .select('value')
      .eq('key', 'founding_lifetime_remaining')
      .maybeSingle();
    if (!counter || counter.value <= 0) {
      res.status(409).json({ error: 'Founding lifetime slots are sold out' });
      return;
    }
  }

  const priceId =
    tier === 'monthly'
      ? process.env.STRIPE_PRICE_MONTHLY
      : tier === 'yearly'
        ? process.env.STRIPE_PRICE_YEARLY
        : process.env.STRIPE_PRICE_LIFETIME;
  if (!priceId) {
    res.status(503).json({ error: 'Stripe price is not configured' });
    return;
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('stripe_customer_id')
    .eq('id', user.id)
    .maybeSingle();
  let customerId = profile?.stripe_customer_id ?? null;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      metadata: { supabase_user_id: user.id },
    });
    customerId = customer.id;
    await supabase
      .from('profiles')
      .update({ stripe_customer_id: customerId })
      .eq('id', user.id);
  }

  const session = await stripe.checkout.sessions.create({
    mode: tier === 'lifetime' ? 'payment' : 'subscription',
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${appUrl}/studio?checkout=success`,
    cancel_url: `${appUrl}/studio?checkout=canceled`,
    metadata: { supabase_user_id: user.id, tier },
  });
  res.json({ url: session.url });
});

app.post('/api/stripe/portal', async (req, res) => {
  const user = await authenticatedUser(req, res);
  if (!user) return;
  if (!stripe) {
    res.status(503).json({ error: 'Stripe is not configured' });
    return;
  }
  const { data: profile } = await supabase
    .from('profiles')
    .select('stripe_customer_id')
    .eq('id', user.id)
    .maybeSingle();
  if (!profile?.stripe_customer_id) {
    res.status(404).json({ error: 'No Stripe customer found' });
    return;
  }
  const session = await stripe.billingPortal.sessions.create({
    customer: profile.stripe_customer_id,
    return_url: `${appUrl}/studio`,
  });
  res.json({ url: session.url });
});

const distDir = path.resolve(process.cwd(), 'dist');
if (isDev) {
  const httpServer = createServer(app);
  const vite = await createViteServer({
    configFile: path.resolve(process.cwd(), 'vite.config.ts'),
    server: {
      middlewareMode: true,
      hmr: { server: httpServer },
      allowedHosts: true,
    },
    appType: 'custom',
  });
  app.use(vite.middlewares);
  app.use('*', async (req, res, next) => {
    try {
      const requestUrl = req.originalUrl || '/';
      let html = await fs.promises.readFile(path.resolve(process.cwd(), 'index.html'), 'utf8');
      html = await vite.transformIndexHtml(requestUrl, html);
      res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
    } catch (error) {
      vite.ssrFixStacktrace(error);
      next(error);
    }
  });
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`FretCheat development server listening on http://0.0.0.0:${port}`);
  });
} else {
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }
  app.listen(port, '0.0.0.0', () => {
    console.log(`FretCheat server listening on http://0.0.0.0:${port}`);
  });
}

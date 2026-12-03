import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { io as ioClient, type Socket as ClientSocket } from 'socket.io-client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app';
import { closeSocket, emitToStore, initSocket } from '../../socket';
import { getCookie, loginAgent } from '../../test/helpers';
import { addStaff, api, makeSeller } from '../orders/orderTestFixtures';
import { User } from '../users/user.model';

describe('M5: removed or suspended staff stop receiving store events', () => {
  let server: http.Server;
  let url: string;
  const clients: ClientSocket[] = [];
  beforeAll(async () => {
    server = http.createServer(createApp());
    initSocket(server);
    await new Promise<void>((r) => server.listen(0, r));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(async () => {
    clients.forEach((c) => c.close());
    await closeSocket();
    await new Promise<void>((r) => server.close(() => r()));
  });

  async function connect(email: string) {
    const { res } = await loginAgent(email, 'Passw0rd!');
    const c = ioClient(url, { transports: ['websocket'], extraHeaders: { cookie: `sq_at=${getCookie(res, 'sq_at')}` }, forceNew: true });
    clients.push(c);
    await new Promise<void>((resolve, reject) => {
      c.on('connect', () => resolve());
      c.on('connect_error', reject);
    });
    await new Promise((r) => setTimeout(r, 150)); // store rooms are joined asynchronously after connect
    return c;
  }
  const got = (c: ClientSocket, ms = 300) =>
    new Promise<boolean>((resolve) => {
      const t = setTimeout(() => resolve(false), ms);
      c.once('ping:test', () => {
        clearTimeout(t);
        resolve(true);
      });
    });

  it('suspending or removing a member takes the live socket out of the store room', async () => {
    const s = await makeSeller('Socket Staff');
    const staff = await addStaff(s.store._id, 'ORDERS');
    const email = (await User.findById(staff.user._id).lean())!.email!;
    const c = await connect(email);

    let p = got(c);
    emitToStore(String(s.store._id), 'ping:test', {});
    expect(await p).toBe(true);

    let res = await s.agent.patch(api(`/seller/staff/${staff.member._id}`)).send({ status: 'disabled' });
    expect(res.status).toBe(200);
    p = got(c);
    emitToStore(String(s.store._id), 'ping:test', {});
    expect(await p).toBe(false);

    res = await s.agent.patch(api(`/seller/staff/${staff.member._id}`)).send({ status: 'active' });
    p = got(c);
    emitToStore(String(s.store._id), 'ping:test', {});
    expect(await p).toBe(true);

    res = await s.agent.delete(api(`/seller/staff/${staff.member._id}`));
    expect(res.status).toBe(204);
    p = got(c);
    emitToStore(String(s.store._id), 'ping:test', {});
    expect(await p).toBe(false);
  });
});

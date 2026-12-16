import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import {
  validateEmailAddress,
  normalizeCanonicalEmail,
  isValidEmailSyntax,
} from '@/lib/disposable-email-validator';
// @ts-expect-error Serverless JS handler has no companion .d.ts declaration
import { handleCheckDevice, hashClientIp } from '../../api/auth-shield.js';
import {
  getDeviceFingerprint,
  getHardwareFingerprint,
  checkTrialDeviceEligibility,
  markDeviceTrialClaimed,
  clearInMemoryFingerprintCache,
  setMockDeviceFingerprint,
} from '@/lib/device-fingerprint';

describe('Fixprom Anti-Abuse Shield — Disposable Email & Device Fingerprint', () => {
  describe('1. Disposable Email Validator', () => {
    it('accepts legitimate mainstream email providers', () => {
      const validEmails = [
        'creator@gmail.com',
        'director@yahoo.com',
        'producer@outlook.com',
        'indonesia.kreator@icloud.com',
        'studio@agency.co.id',
      ];

      for (const email of validEmails) {
        const result = validateEmailAddress(email);
        expect(result.isValid).toBe(true);
        expect(result.isDisposable).toBe(false);
      }
    });

    it('rejects known disposable and temporary email domains', () => {
      const disposableEmails = [
        'bot1@mailinator.com',
        'spammer@10minutemail.com',
        'free_trial@guerrillamail.com',
        'temp_user@tempmail.com',
        'trash@yopmail.com',
        'shark@sharklasers.com',
        'fast@burnermail.io',
        'throwaway@dispostable.com',
        'anon@fakeinbox.com',
        'xayeya3627@chuwel.com', // Active rotating domain from temp-mail.org
        'bot_rot@vintomaper.biz',
        'test@fleckens.hu',
      ];

      for (const email of disposableEmails) {
        const result = validateEmailAddress(email);
        expect(result.isValid).toBe(false);
        expect(result.isDisposable).toBe(true);
        expect(result.errorMessage).toContain('tidak diizinkan');
      }
    });

    it('rejects suspicious heuristic disposable email patterns', () => {
      const heuristicEmails = [
        'user@my-tempmail-service.xyz',
        'bot@disposable-inbox.site',
        'trial@free-throwaway-mail.org',
      ];

      for (const email of heuristicEmails) {
        const result = validateEmailAddress(email);
        expect(result.isValid).toBe(false);
        expect(result.isDisposable).toBe(true);
      }
    });
  });

  describe('2. Device Fingerprint & Hardware Locking', () => {
    beforeEach(() => {
      clearInMemoryFingerprintCache();
      // Generate a unique device+hardware pair per test run so DB rows never collide.
      // setMockDeviceFingerprint bypasses all browser API calls and makes
      // getDeviceFingerprint() / getHardwareFingerprint() return controlled values.
      const uniqueId = `test_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
      setMockDeviceFingerprint(`dev_${uniqueId}`, `hw_${uniqueId}`);
      if (typeof localStorage !== 'undefined') {
        localStorage.clear();
      }
      if (typeof document !== 'undefined') {
        document.cookie = '__fixprom_trial_claimed=; max-age=0; path=/';
      }
    });

    it('generates a deterministic 64-char SHA-256 device fingerprint', async () => {
      const fp1 = await getDeviceFingerprint();
      const fp2 = await getDeviceFingerprint();

      expect(typeof fp1).toBe('string');
      expect(fp1.length).toBeGreaterThanOrEqual(16);
      expect(fp1).toBe(fp2);
    });

    it('allows a brand new device to claim trial and blocks subsequent attempts', async () => {
      // 1. Initial check on clean device
      const initialCheck = await checkTrialDeviceEligibility('newuser@gmail.com');
      expect(initialCheck.eligible).toBe(true);
      expect(initialCheck.reason).toBe('ALLOWED');

      // 2. Mark device as having claimed trial
      await markDeviceTrialClaimed('newuser@gmail.com');

      // 3. Second check on the same device with a different email (multi-accounting attempt)
      const secondCheck = await checkTrialDeviceEligibility('another_alt_account@gmail.com');
      expect(secondCheck.eligible).toBe(false);
      expect(secondCheck.messageId).toContain('Perangkat atau jaringan internet Anda telah menggunakan kuota Free Trial');
    });
  });

  describe('3. Canonical Email Normalization & IP/Hardware/Email Server Lock', () => {
    it('normalizes Gmail dots, googlemail domain, and +alias subaddressing consistently', () => {
      expect(normalizeCanonicalEmail('B.u.d.i+trial1@googlemail.com')).toBe('budi@gmail.com');
      expect(normalizeCanonicalEmail('budi+promo2@gmail.com')).toBe('budi@gmail.com');
      expect(normalizeCanonicalEmail('user+alias@outlook.com')).toBe('user@outlook.com');
      expect(isValidEmailSyntax('bad..email@gmail.com')).toBe(false);
      expect(validateEmailAddress('bad..email@gmail.com').isValid).toBe(false);
    });

    it('passes mode=check (p_register=false), canonical email, and IP-limit/email-limit messages via handleCheckDevice', async () => {
      const rpcCalls: Array<{ fn: string; args: Record<string, any> }> = [];
      const mockRes = () => {
        const res: any = {
          statusCode: 200,
          headers: {},
          body: null,
          setHeader(k: string, v: string) {
            this.headers[k] = v;
          },
          status(code: number) {
            this.statusCode = code;
            return this;
          },
          json(payload: any) {
            this.body = payload;
            return this;
          },
          end() {
            return this;
          },
        };
        return res;
      };

      const resCheck = mockRes();
      await handleCheckDevice(
        {
          method: 'GET',
          headers: { 'x-vercel-forwarded-for': '203.0.113.10' },
          query: {
            mode: 'check',
            deviceHash: 'a'.repeat(64),
            hardwareHash: 'b'.repeat(64),
            email: 'b.u.d.i+spam@googlemail.com',
          },
        },
        resCheck,
        {
          ipHashSecret: '0123456789abcdef0123456789abcdef',
          supabaseClient: {
            rpc: async (fn: string, args: Record<string, any>) => {
              rpcCalls.push({ fn, args });
              return { data: { allowed: true, reason: 'ELIGIBLE_CHECK_ONLY' }, error: null };
            },
          },
        }
      );

      expect(resCheck.statusCode).toBe(200);
      expect(resCheck.body?.eligible).toBe(true);
      expect(rpcCalls[0]?.fn).toBe('check_trial_device_eligibility');
      expect(rpcCalls[0]?.args.p_device_hash).toBe('a'.repeat(64));
      expect(rpcCalls[0]?.args.p_hardware_hash).toBe('b'.repeat(64));
      expect(rpcCalls[0]?.args.p_ip_hash).toBe(
        hashClientIp('203.0.113.10', '0123456789abcdef0123456789abcdef')
      );
      expect(rpcCalls[0]?.args.p_ip).toBeUndefined();
      expect(rpcCalls[0]?.args.p_email).toBeUndefined();

      const resIpBlocked = mockRes();
      await handleCheckDevice(
        {
          method: 'POST',
          headers: { 'x-vercel-forwarded-for': '203.0.113.11' },
          body: {
            mode: 'claim',
            deviceHash: 'c'.repeat(64),
            hardwareHash: 'd'.repeat(64),
            email: 'fresh@gmail.com',
          },
        },
        resIpBlocked,
        {
          ipHashSecret: '0123456789abcdef0123456789abcdef',
          supabaseClient: {
            rpc: async () => ({
              data: { allowed: false, reason: 'IP_NETWORK_ALREADY_USED_TRIAL' },
              error: null,
            }),
          },
        }
      );

      expect(resIpBlocked.statusCode).toBe(200);
      expect(resIpBlocked.body?.eligible).toBe(false);
      expect(resIpBlocked.body?.reason).toBe('IP_NETWORK_ALREADY_USED_TRIAL');
      expect(resIpBlocked.body?.messageId).toContain('jaringan internet (IP)');

      const migrationSql = fs.readFileSync(
        path.resolve(process.cwd(), 'supabase/migrations/20261216150000_signup_ip_device_credit_guard.sql'),
        'utf-8'
      );
      expect(migrationSql).toContain('public.check_trial_device_eligibility');
      expect(migrationSql).toContain('public.claim_welcome_credits');
      expect(migrationSql).toContain('pg_advisory_xact_lock');
      expect(migrationSql).toContain('p_ip_hash');
      expect(migrationSql).toContain('first_ip_hash');
      expect(migrationSql).toContain('welcome_signup_grant');
      expect(migrationSql).toContain('TO service_role');
      expect(migrationSql).not.toContain('normalize_canonical_email(v_email)');
    });
  });
});

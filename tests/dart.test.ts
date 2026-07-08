import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseDartRss, parseOpenDart } from '../server/sources/kr/dart';

const xml = readFileSync(join(__dirname, 'fixtures', 'dart-today.xml'), 'utf-8');

describe('dart 어댑터 — RSS 경로(기본, 무키)', () => {
  const items = parseDartRss(xml);

  it('공시 항목을 파싱한다', () => {
    expect(items).toHaveLength(2);
    expect(items[0].title).toBe('단일판매ㆍ공급계약체결 (한빛전자)');
    expect(items[0].link).toContain('rcpNo=20260707800123');
  });

  it('KST pubDate를 UTC ISO로 변환한다', () => {
    expect(items[0].publishedAt).toBe('2026-07-07T07:12:00.000Z'); // 16:12 KST
  });
});

describe('dart 어댑터 — OpenDART 경로(선택, DART_API_KEY)', () => {
  it('list.json을 NewsItem[]로 변환한다', () => {
    const items = parseOpenDart({
      status: '000',
      message: '정상',
      list: [
        { corp_name: '한빛전자', report_nm: '단일판매ㆍ공급계약체결', rcept_no: '20260707800123', rcept_dt: '20260707' },
      ],
    });
    expect(items).toHaveLength(1);
    expect(items[0].title).toBe('한빛전자 — 단일판매ㆍ공급계약체결');
    expect(items[0].link).toBe('https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20260707800123');
    expect(items[0].publishedAt).toBe('2026-07-07T00:00:00.000Z'); // 접수일 09:00 KST
  });

  it('OpenDART 에러 status는 예외로 승격한다', () => {
    expect(() => parseOpenDart({ status: '020', message: '요청 제한 초과' })).toThrow(/020/);
  });
});

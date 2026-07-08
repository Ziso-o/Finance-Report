/**
 * 소스 어댑터 등록 지점.
 * T3(미장) / T4(국장) 회차에서 소스별 어댑터를 하나씩 추가한다.
 */
import { registerAdapter } from './registry';
import { fetchInfomax } from './kr/infomax';
import { fetchNaverFinance } from './kr/naverFinance';
import { fetchHkMk } from './kr/hkMk';
import { fetchDart } from './kr/dart';
import { fetchMarketwatchCnbc } from './us/marketwatchCnbc';
import { fetchFinviz } from './us/finviz';
import { fetchSecEdgar } from './us/secEdgar';
import { fetchEconCalendar } from './us/econCalendar';

registerAdapter('infomax', fetchInfomax);
registerAdapter('naver-finance', fetchNaverFinance);
registerAdapter('hk-mk', fetchHkMk);
registerAdapter('dart', fetchDart);
registerAdapter('marketwatch-cnbc', fetchMarketwatchCnbc);
registerAdapter('finviz', fetchFinviz);
registerAdapter('sec-8k', fetchSecEdgar);
registerAdapter('econ-calendar', fetchEconCalendar);

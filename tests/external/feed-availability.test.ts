import RssParser from 'rss-parser';
// フィード取得テスト
import { describe, expect, it } from 'vitest';
import { exponentialBackoff } from '../../src/feed/common-util';
import { FEED_INFO_LIST, type FeedInfo } from '../../src/resources/feed-info-list';

const rssParser = new RssParser();
const REQUEST_TIMEOUT_MS = 10_000;
const RETRY_BASE_WAIT_MS = 1_000;
const RETRIES = 2;
// 最大3回のリクエストと2秒・4秒の待機を含めて、取得エラーをテストに返す。
const TEST_TIMEOUT_MS = 60_000;

describe('フィードが取得可能', () => {
  FEED_INFO_LIST.map((feedInfo: FeedInfo) => {
    const testTitle = `${feedInfo.label} / ${feedInfo.url}`;
    it.concurrent(
      testTitle,
      async () => {
        const feed = await exponentialBackoff(
          async () => {
            // FeedCrawlerと同じfetchを使い、日本語のパスやリダイレクトも処理する。
            const response = await fetch(feedInfo.url, {
              signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
            });
            if (!response.ok) {
              throw new Error(`HTTP ${response.status} ${response.url}`);
            }
            return rssParser.parseString(await response.text());
          },
          RETRY_BASE_WAIT_MS,
          RETRIES,
        );
        expect(feed.items.length).toBeGreaterThanOrEqual(0);
      },
      TEST_TIMEOUT_MS,
    );
  });
});

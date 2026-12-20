import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rss, parseFeed } from '../src/feeds.mjs'

const source = { name: '测试', url: 'https://example.org/feed' }

test('输出可解析的 RSS，保留中文和 XML 特殊字符', () => {
  const title = 'A & B 的 <新闻>'
  const url = 'https://example.org/post/?x=1&y=2'
  const xml = rss([{ title, url, date: '2026-01-01', summary: '你好', category: '新闻' }])
  assert.deepEqual(parseFeed(xml, source), [{ title, url, source: '测试' }])
})
test('解析 Atom 链接，排除危险协议并按 URL 去重', () => {
  const item = '<entry><title><![CDATA[Swift & iOS]]></title><link rel="self" href="/feed"/><link href="/post"/></entry>'
  const bad = '<entry><title>测试</title><link href="javascript:alert(1)"/></entry>'
  assert.deepEqual(parseFeed('<feed>' + item + item + bad + '</feed>', source),
    [{ title: 'Swift & iOS', url: 'https://example.org/post', source: '测试' }])
  assert.throws(() => parseFeed('<!DOCTYPE a><a/>', source))
})

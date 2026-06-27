# MiniMax 语音合成 API 参考

> 来源: MiniMax 官方文档 — 异步长文本语音合成 (t2a_async_v2)
> 项目使用: model=`speech-2.8-hd`, voice_id=`audiobook_male_1`

---

## 1. 创建合成任务

```
POST https://api.minimaxi.com/v1/t2a_async_v2
```

### Headers

| Header | 值 | 必填 |
|--------|-----|:--:|
| Authorization | `Bearer <API_key>` | ✅ |
| Content-Type | `application/json` | ✅ |

> API Key 获取: [MiniMax 平台 → 账户管理 → 接口密钥](https://platform.minimaxi.com/user-center/basic-information/interface-key)

### Request Body

```json
{
  "model": "speech-2.8-hd",
  "text": "待合成文本，最长5万字符。",
  "voice_setting": {
    "voice_id": "audiobook_male_1",
    "speed": 1,
    "vol": 1,
    "pitch": 1
  },
  "audio_setting": {
    "audio_sample_rate": 32000,
    "bitrate": 128000,
    "format": "mp3",
    "channel": 2
  },
  "pronunciation_dict": {
    "tone": ["危险/dangerous"]
  },
  "language_boost": "auto",
  "voice_modify": {
    "pitch": 0,
    "intensity": 0,
    "timbre": 0,
    "sound_effects": "spacious_echo"
  }
}
```

### 参数说明

| 字段 | 类型 | 必填 | 说明 |
|------|------|:--:|------|
| `model` | enum | ✅ | 模型版本 |
| `text` | string | ✅ | 待合成文本，最长 5 万字符。与 `text_file_id` 二选一 |
| `text_file_id` | string | ❌ | 文本文件 ID，与 `text` 二选一 |
| `voice_setting` | object | ❌ | 音色设置 |
| `voice_setting.voice_id` | string | ❌ | 音色 ID |
| `voice_setting.speed` | number | ❌ | 语速，默认 1 |
| `voice_setting.vol` | number | ❌ | 音量，默认 1 |
| `voice_setting.pitch` | number | ❌ | 音调，默认 1 |
| `audio_setting` | object | ❌ | 音频输出设置 |
| `audio_setting.audio_sample_rate` | int | ❌ | 采样率，默认 32000 |
| `audio_setting.bitrate` | int | ❌ | 码率，默认 128000 |
| `audio_setting.format` | string | ❌ | 格式，默认 `mp3` |
| `audio_setting.channel` | int | ❌ | 声道数，默认 2 |
| `pronunciation_dict` | object | ❌ | 发音字典 |
| `pronunciation_dict.tone` | string[] | ❌ | 声调控制，格式: `"词语/音标"` |
| `language_boost` | string | ❌ | 语言增强，默认 `"auto"` |
| `voice_modify` | object | ❌ | 声音修饰 |
| `voice_modify.pitch` | number | ❌ | 音调偏移，-12~12（>0 偏女性，<0 偏男性） |
| `voice_modify.intensity` | number | ❌ | 强度，-100~100 |
| `voice_modify.timbre` | number | ❌ | 音色，-100~100 |
| `voice_modify.sound_effects` | string | ❌ | 音效，如 `"spacious_echo"`、`"chorus"`、`"radio"` |

### 模型版本

| 模型 | 说明 |
|------|------|
| `speech-2.8-hd` | 2.8 版高清（**项目使用**） |
| `speech-2.8-turbo` | 2.8 版快速 |
| `speech-2.6-hd` | 2.6 版高清 |
| `speech-2.6-turbo` | 2.6 版快速 |
| `speech-02-hd` | 02 版高清 |
| `speech-02-turbo` | 02 版快速 |
| `speech-01-hd` | 01 版高清 |
| `speech-01-turbo` | 01 版快速 |

### 语气词标签（仅 speech-2.8 系列）

在 `text` 中插入标签可添加语气效果:

`(laughs)` `(chuckle)` `(coughs)` `(sighs)` `(breath)` `(pant)` `(gasps)` `(crying)` `(whistles)` `(applause)` 等 22 种

---

## 2. 响应 (200)

```json
{
  "task_id": 95157322514444,
  "task_token": "eyJhbGciOiJSUz...",
  "file_id": 95157322514444,
  "usage_characters": 101,
  "base_resp": {
    "status_code": 0,
    "status_msg": "success"
  }
}
```

| 字段 | 类型 | 说明 |
|------|------|------|
| `task_id` | integer | 任务 ID |
| `task_token` | string | 任务密钥信息 |
| `file_id` | integer | 文件 ID |
| `usage_characters` | integer | 计费字符数 |
| `base_resp.status_code` | integer | 状态码，0=成功 |
| `base_resp.status_msg` | string | 状态消息 |

---

## 3. 查询任务状态

```
GET https://api.minimaxi.com/v1/query/t2a_async_query_v2?task_id=<task_id>
```

Header: `Authorization: Bearer <API_key>`

轮询直到 `status` 为 `Success`（通常 10~60 秒）。

---

## 4. 下载音频文件

```
GET https://api.minimaxi.com/v1/files/retrieve?file_id=<file_id>
```

Header: `Authorization: Bearer <API_key>`

### 返回文件

| 字段 | 内容 |
|------|------|
| `title` | 音频标题对应的文件（音频 + 字幕 + 附加信息） |
| `content` | 正文对应的文件（同上） |
| `extra` | 额外信息 JSON（音频元数据） |

每个字段非空时提供 3 种文件：

- **音频文件**: 格式遵循请求体 `audio_setting.format`
- **字幕文件**: `.txt` / `.titles` — 精确到句的时间戳和文本
- **额外信息 JSON**: 音频文件相关的附加信息

---

## 5. 项目使用的默认配置

```typescript
// src/lib/minimaxTts.ts
const payload = {
  model: storyboard.voice.model,           // "speech-2.8-hd"
  text: getFullNarration(storyboard),
  voice_setting: {
    voice_id: storyboard.voice.voiceId,    // "audiobook_male_1"
    speed: storyboard.voice.speed,         // 1
    vol: storyboard.voice.vol,             // 1
    pitch: storyboard.voice.pitch          // 1
  },
  audio_setting: {
    audio_sample_rate: 32000,
    bitrate: 128000,
    format: "mp3",
    channel: 2
  },
  language_boost: "auto"
};
```

### API Key 获取

1. 登录 [platform.minimaxi.com](https://platform.minimaxi.com)
2. 账户管理 → 接口密钥
3. 复制 key 到项目 `.minimax-key` 文件或设置环境变量 `MINIMAX_API_KEY`

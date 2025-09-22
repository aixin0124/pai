#!/usr/bin/env node
/**
 * 生成模拟心率数据脚本
 * 用途：
 *  1. 产生指定时长/频率的心率数据 JSON 文件（默认 5 分钟，1 秒一次）
 *  2. 可用于离线分析 / 图表截图 / 评审材料附录
 *
 * 使用方式：
 *  node scripts/generate_heart_data.js --minutes 10 --interval 1000 --outfile heart_sample.json 
 *  参数：
 *    --minutes <number>  生成时长(分钟) 默认 5
 *    --interval <ms>     采样间隔(毫秒) 默认 1000
 *    --outfile <path>    输出文件路径  默认 ./heart_data.json
 *    --resting <bpm>     静息心率基线  默认 72
 *    --variance <bpm>    每次波动最大幅度 默认 8
 *    --spikeChance <0-1> 产生短暂峰值的概率 默认 0.03
 *    --seed <number>     固定随机种子（便于复现实验）
 */

const fs = require('fs');

function parseArgs() {
  const args = process.argv.slice(2);
  const opts = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      const key = args[i].slice(2);
      const val = args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : 'true';
      opts[key] = val;
    }
  }
  return opts;
}

function seededRandom(seed) {
  let x = Math.sin(seed++) * 10000;
  return function () {
    x = Math.sin(seed++) * 10000;
    return x - Math.floor(x);
  };
}

function main() {
  const opts = parseArgs();
  const minutes = parseInt(opts.minutes || '5', 10);
  const interval = parseInt(opts.interval || '1000', 10);
  const resting = parseInt(opts.resting || '72', 10);
  const variance = parseInt(opts.variance || '8', 10);
  const spikeChance = parseFloat(opts.spikeChance || '0.03');
  const outfile = opts.outfile || 'heart_data.json';
  const seed = opts.seed ? parseInt(opts.seed, 10) : Date.now();

  const rand = seededRandom(seed);
  const total = Math.floor((minutes * 60 * 1000) / interval);
  const data = [];

  let current = resting;

  for (let i = 0; i < total; i++) {
    // 基线轻微波动（平滑）
    const drift = (rand() - 0.5) * (variance / 2);
    current += drift;

    // 短暂峰值/下降模拟（运动 / 情绪波动）
    if (rand() < spikeChance) {
      const spikeDir = rand() < 0.6 ? 1 : -1; // 上升概率略高
      current += spikeDir * (variance * (1.5 + rand()));
    }

    // 轻微回归基线（避免偏离过远）
    current += (resting - current) * 0.05;

    // 限制范围（人体合理区间，可调整）
    if (current < 45) current = 45 + rand() * 2;
    if (current > 160) current = 160 - rand() * 2;

    data.push({
      t: i * interval,          // 相对时间 ms
      ts: Date.now() + i * interval, // 绝对时间戳（可换成起始统一）
      bpm: Math.round(current)
    });
  }

  const out = {
    meta: {
      generatedAt: new Date().toISOString(),
      minutes, interval, resting, variance, spikeChance, seed,
      totalPoints: data.length,
      description: 'Synthetic heart rate time-series for demo / analysis.'
    },
    data
  };

  fs.writeFileSync(outfile, JSON.stringify(out, null, 2), 'utf8');
  console.log(`[OK] 生成完成 -> ${outfile} (${data.length} points)`);
}

main();

import { generateHistory } from "../utils/dataGenerators";

export const initialState = {
  cpu: {
    usage: 42,
    temp: 61,
    cores: [38, 55, 29, 71, 44, 60, 33, 48],
    history: generateHistory(42, 20, 60),
  },
  ram: {
    used: 11.2,
    total: 32,
    history: generateHistory(35, 15, 60),
  },
  disk: [],
  net: {
    download: 12.4,
    upload: 3.1,
    history: generateHistory(30, 40),
  },
  uptime: 0,
  processes: 312,
  load: [1.24, 0.98, 0.76],
};

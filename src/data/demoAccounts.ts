import type { Role } from './dinig';

export type DemoAccount = {
  name: string;
  email: string;
  password: string;
  role: Role;
};

// Fictional credentials for local demos only; never use these for real accounts.
export const DEMO_ACCOUNTS: DemoAccount[] = [
  { name: 'Sam Employee', email: 'sam.employee@dinig.test', password: 'DinigEmployeeDemo123!', role: 'Employee' },
  { name: 'Alaisa Guillena', email: 'alaisa.guillena@dinig.test', password: 'DoHiAWUdJ0x0bJAG', role: 'Coordinator' },
  { name: 'Kyle Aaron Gonzales', email: 'kyle.aaron.gonzales@dinig.test', password: 'IvJuwGV5N5MMJG4J', role: 'Coordinator' },
  { name: 'Mark Christian Mineque', email: 'mark.christian.mineque@dinig.test', password: '6CWiKgsl98fn3rDf', role: 'Coordinator' },
  { name: 'John Benedict Lenesis', email: 'john.benedict.lenesis@dinig.test', password: 'RWM3vZFh0ym1ZLhS', role: 'Coordinator' },
  { name: 'Kate Carange', email: 'kate.carange@dinig.test', password: '6yhgHv617He9zMB_', role: 'Coordinator' },
  { name: 'Alliah Daguplo', email: 'alliah.daguplo@dinig.test', password: 'nsvnisO0aUyPFcpB', role: 'Coordinator' },
  { name: 'Grace Revamonte', email: 'grace.revamonte@dinig.test', password: 'b0Tuw9o2zMrLnq1Y', role: 'Coordinator' },
  { name: 'Uziah Bagsik', email: 'uziah.bagsik@dinig.test', password: '3z23mcj7iiqdzkea', role: 'Coordinator' },
  { name: 'Key Love Aranggo', email: 'key.love.aranggo@dinig.test', password: 'e0_b0arjbTWSnq7o', role: 'Coordinator' },
  { name: 'HR Manager / Supervisor', email: 'hr.manager@dinig.test', password: '7xiKVYtLk8kuln6J', role: 'Manager' },
  { name: 'Management', email: 'management@dinig.test', password: 'ITH9q3YQoA0PqkZj', role: 'Management' },
];

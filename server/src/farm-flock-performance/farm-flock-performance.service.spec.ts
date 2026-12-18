import { Test, TestingModule } from '@nestjs/testing';
import { FarmFlockPerformanceService } from './farm-flock-performance.service';

describe('FarmFlockPerformanceService', () => {
  let service: FarmFlockPerformanceService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [FarmFlockPerformanceService],
    }).compile();

    service = module.get<FarmFlockPerformanceService>(FarmFlockPerformanceService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

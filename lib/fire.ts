export type HouseEvent = {
  id: number;
  type: "house";
  year: number;
  downPayment: number;
  monthlyMortgage: number;
  mortgageYears: number;
  interestRate: number;
};

export type ChildEvent = {
  id: number;
  type: "child";
  year: number;
  oneTimeCost: number;
  yearlyCost: number;
};

export type MarriageEvent = {
  id: number;
  type: "marriage";
  year: number;
  cost: number;
};

export type LifeEvent = HouseEvent | ChildEvent | MarriageEvent;

export type RetirementInputs = {
  currentYear: number;
  husbandAge: number;
  wifeAge: number;
  currentSavings: number;

  husbandIncome: number;
  wifeIncome: number;

  monthlyLivingExpenses: number;

  currentMonthlyMortgage: number;
  currentMortgageYearsLeft: number;

  annualInterestRate: number;
  annualIncomeGrowthRate: number;
  annualInflationRate: number;

  targetRetirementSavings: number;
  retirementMonthlyExpenses: number;

  husbandMonthlyPension: number;
  wifeMonthlyPension: number;
  husbandPensionStartAge: number;
  wifePensionStartAge: number;

  lifeEvents: LifeEvent[];
};

export type ChartPoint = {
  year: number;
  savings: number;
};

export type RetirementResult = {
  retirementYear: number | null;
  yearsToRetirement: number | null;
  husbandRetirementAge: number | null;
  wifeRetirementAge: number | null;
  remainingGap: number | null;
  retirementSustainableYears: number | null;
  husbandMoneyLastsUntilAge: number | null;
  wifeMoneyLastsUntilAge: number | null;
  message: string;
  chartData: ChartPoint[];
};

function isValidLifeEvent(event: LifeEvent) {
  if (event.type === "marriage") {
    return event.year > 0 && event.cost >= 0;
  }

  if (event.type === "child") {
    return event.year > 0 && event.oneTimeCost >= 0 && event.yearlyCost >= 0;
  }

  if (event.type === "house") {
    return (
      event.year > 0 &&
      event.downPayment >= 0 &&
      event.monthlyMortgage >= 0 &&
      event.mortgageYears >= 0 &&
      event.interestRate >= 0
    );
  }

  return false;
}

function getLifeEventCostsForYear(year: number, lifeEvents: LifeEvent[]) {
  let oneTimeCost = 0;
  let recurringCost = 0;

  for (const event of lifeEvents) {
    if (event.type === "marriage") {
      if (event.year === year) {
        oneTimeCost += event.cost;
      }
    }

    if (event.type === "child") {
      if (event.year === year) {
        oneTimeCost += event.oneTimeCost;
      }

      if (year >= event.year) {
        recurringCost += event.yearlyCost;
      }
    }

    if (event.type === "house") {
      if (event.year === year) {
        oneTimeCost += event.downPayment;
      }

      if (year >= event.year && year < event.year + event.mortgageYears) {
        recurringCost += event.monthlyMortgage * 12;
      }
    }
  }

  return {
    oneTimeCost,
    recurringCost,
  };
}

function simulateRetirementPhase(params: {
  retirementYear: number;
  retirementSavings: number;
  retirementMonthlyExpenses: number;
  annualInterestRate: number;
  annualInflationRate: number;
  husbandRetirementAge: number;
  wifeRetirementAge: number;
  husbandMonthlyPension: number;
  wifeMonthlyPension: number;
  husbandPensionStartAge: number;
  wifePensionStartAge: number;
  currentMonthlyMortgage: number;
  currentMortgageYearsLeft: number;
  currentYear: number;
  lifeEvents: LifeEvent[];
}) {
  const {
    retirementYear,
    retirementSavings,
    retirementMonthlyExpenses,
    annualInterestRate,
    annualInflationRate,
    husbandRetirementAge,
    wifeRetirementAge,
    husbandMonthlyPension,
    wifeMonthlyPension,
    husbandPensionStartAge,
    wifePensionStartAge,
    currentMonthlyMortgage,
    currentMortgageYearsLeft,
    currentYear,
    lifeEvents,
  } = params;

  let savings = retirementSavings;
  let years = 0;

  const maxRetirementYears = 60;
  const interestRate = annualInterestRate / 100;
  const inflationRate = annualInflationRate / 100;

  while (years < maxRetirementYears && savings > 0) {
    const year = retirementYear + years;
    const currentHusbandAge = husbandRetirementAge + years;
    const currentWifeAge = wifeRetirementAge + years;

    const baseRetirementExpenses =
      retirementMonthlyExpenses * 12 * Math.pow(1 + inflationRate, years);

    const lifeEventCosts = getLifeEventCostsForYear(year, lifeEvents);

    const currentMortgageRecurringCost =
      year < currentYear + currentMortgageYearsLeft
        ? currentMonthlyMortgage * 12
        : 0;

    const husbandAnnualPension =
      currentHusbandAge >= husbandPensionStartAge ? husbandMonthlyPension * 12 : 0;

    const wifeAnnualPension =
      currentWifeAge >= wifePensionStartAge ? wifeMonthlyPension * 12 : 0;

    const totalAnnualPension = husbandAnnualPension + wifeAnnualPension;
    const interest = savings * interestRate;

    savings =
      savings +
      interest +
      totalAnnualPension -
      baseRetirementExpenses -
      currentMortgageRecurringCost -
      lifeEventCosts.oneTimeCost -
      lifeEventCosts.recurringCost;

    if (savings <= 0) {
      break;
    }

    years++;
  }

  return {
    sustainableYears: years,
  };
}

export function calculateRetirementPlan(
  inputs: RetirementInputs
): RetirementResult {
  const {
    currentYear,
    husbandAge,
    wifeAge,
    currentSavings,
    husbandIncome,
    wifeIncome,
    monthlyLivingExpenses,
    currentMonthlyMortgage,
    currentMortgageYearsLeft,
    annualInterestRate,
    annualIncomeGrowthRate,
    annualInflationRate,
    targetRetirementSavings,
    retirementMonthlyExpenses,
    husbandMonthlyPension,
    wifeMonthlyPension,
    husbandPensionStartAge,
    wifePensionStartAge,
    lifeEvents,
  } = inputs;

  const areEventsValid = lifeEvents.every(isValidLifeEvent);

  if (
    currentYear <= 0 ||
    husbandAge <= 0 ||
    wifeAge <= 0 ||
    currentSavings < 0 ||
    husbandIncome < 0 ||
    wifeIncome < 0 ||
    monthlyLivingExpenses < 0 ||
    currentMonthlyMortgage < 0 ||
    currentMortgageYearsLeft < 0 ||
    annualInterestRate < 0 ||
    annualIncomeGrowthRate < 0 ||
    annualInflationRate < 0 ||
    targetRetirementSavings <= 0 ||
    retirementMonthlyExpenses < 0 ||
    husbandMonthlyPension < 0 ||
    wifeMonthlyPension < 0 ||
    husbandPensionStartAge <= 0 ||
    wifePensionStartAge <= 0 ||
    !areEventsValid
  ) {
    return {
      retirementYear: null,
      yearsToRetirement: null,
      husbandRetirementAge: null,
      wifeRetirementAge: null,
      remainingGap: null,
      retirementSustainableYears: null,
      husbandMoneyLastsUntilAge: null,
      wifeMoneyLastsUntilAge: null,
      message: "请输入有效的非负数，且目标退休存款必须大于 0。",
      chartData: [],
    };
  }

  let savings = currentSavings;
  let yearOffset = 0;

  const maxYears = 60;
  const chartData: ChartPoint[] = [];

  const interestRate = annualInterestRate / 100;
  const incomeGrowthRate = annualIncomeGrowthRate / 100;
  const inflationRate = annualInflationRate / 100;

  while (yearOffset <= maxYears) {
    const year = currentYear + yearOffset;

    chartData.push({
      year,
      savings: Math.round(savings),
    });

    if (savings >= targetRetirementSavings) {
      const husbandRetirementAge = husbandAge + yearOffset;
      const wifeRetirementAge = wifeAge + yearOffset;

      const retirementSimulation = simulateRetirementPhase({
        retirementYear: year,
        retirementSavings: savings,
        retirementMonthlyExpenses,
        annualInterestRate,
        annualInflationRate,
        husbandRetirementAge,
        wifeRetirementAge,
        husbandMonthlyPension,
        wifeMonthlyPension,
        husbandPensionStartAge,
        wifePensionStartAge,
        currentMonthlyMortgage,
        currentMortgageYearsLeft,
        currentYear,
        lifeEvents,
      });

      return {
        retirementYear: year,
        yearsToRetirement: yearOffset,
        husbandRetirementAge,
        wifeRetirementAge,
        remainingGap: Math.max(0, targetRetirementSavings - savings),
        retirementSustainableYears: retirementSimulation.sustainableYears,
        husbandMoneyLastsUntilAge:
          husbandRetirementAge + retirementSimulation.sustainableYears,
        wifeMoneyLastsUntilAge:
          wifeRetirementAge + retirementSimulation.sustainableYears,
        message: "计算完成。",
        chartData,
      };
    }

    const annualIncome =
      (husbandIncome + wifeIncome) * Math.pow(1 + incomeGrowthRate, yearOffset);

    const annualLivingExpenses =
      monthlyLivingExpenses * 12 * Math.pow(1 + inflationRate, yearOffset);

    const currentMortgageRecurringCost =
      yearOffset < currentMortgageYearsLeft ? currentMonthlyMortgage * 12 : 0;

    const lifeEventCosts = getLifeEventCostsForYear(year, lifeEvents);
    const interest = savings * interestRate;

    savings =
      savings +
      annualIncome +
      interest -
      annualLivingExpenses -
      currentMortgageRecurringCost -
      lifeEventCosts.oneTimeCost -
      lifeEventCosts.recurringCost;

    yearOffset++;
  }

  return {
    retirementYear: null,
    yearsToRetirement: null,
    husbandRetirementAge: null,
    wifeRetirementAge: null,
    remainingGap: Math.max(0, targetRetirementSavings - savings),
    retirementSustainableYears: null,
    husbandMoneyLastsUntilAge: null,
    wifeMoneyLastsUntilAge: null,
    message: "按照当前参数，60 年内可能无法达到退休目标。",
    chartData,
  };
}
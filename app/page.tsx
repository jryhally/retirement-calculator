"use client";

import { useEffect, useState } from "react";
import InputField from "../components/InputField";
import { calculateRetirementPlan, type LifeEvent } from "../lib/fire";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
} from "recharts";

type ChartDataPoint = {
  year: number;
  savings: number;
};

type HouseEventUI = {
  id: number;
  type: "house";
  year: number;
  downPayment: number;
  monthlyMortgage: number;
  mortgageYears: number;
  interestRate: number;
};

type ChildEventUI = {
  id: number;
  type: "child";
  year: number;
  oneTimeCost: number;
  yearlyCost: number;
};

type MarriageEventUI = {
  id: number;
  type: "marriage";
  year: number;
  cost: number;
};

type LifeEventUI = HouseEventUI | ChildEventUI | MarriageEventUI;

const STORAGE_KEY = "retirementCalculatorV4";

export default function Home() {
  const currentCalendarYear = new Date().getFullYear();

  const [currentYear, setCurrentYear] = useState(currentCalendarYear);
  const [husbandAge, setHusbandAge] = useState(30);
  const [wifeAge, setWifeAge] = useState(28);
  const [currentSavings, setCurrentSavings] = useState(500000);

  const [husbandIncome, setHusbandIncome] = useState(300000);
  const [wifeIncome, setWifeIncome] = useState(200000);

  const [monthlyLivingExpenses, setMonthlyLivingExpenses] = useState(15000);

  const [currentMonthlyMortgage, setCurrentMonthlyMortgage] = useState(12000);
  const [currentMortgageYearsLeft, setCurrentMortgageYearsLeft] = useState(20);

  const [annualInterestRate, setAnnualInterestRate] = useState(3);
  const [annualIncomeGrowthRate, setAnnualIncomeGrowthRate] = useState(3);
  const [annualInflationRate, setAnnualInflationRate] = useState(2);

  const [targetRetirementSavings, setTargetRetirementSavings] = useState(5000000);
  const [retirementMonthlyExpenses, setRetirementMonthlyExpenses] = useState(20000);

  const [husbandMonthlyPension, setHusbandMonthlyPension] = useState(5000);
  const [wifeMonthlyPension, setWifeMonthlyPension] = useState(4000);
  const [husbandPensionStartAge, setHusbandPensionStartAge] = useState(60);
  const [wifePensionStartAge, setWifePensionStartAge] = useState(60);

  const [lifeEvents, setLifeEvents] = useState<LifeEventUI[]>([
    {
      id: 1,
      type: "marriage",
      year: currentCalendarYear + 1,
      cost: 150000,
    },
    {
      id: 2,
      type: "house",
      year: currentCalendarYear + 2,
      downPayment: 500000,
      monthlyMortgage: 12000,
      mortgageYears: 30,
      interestRate: 3.2,
    },
    {
      id: 3,
      type: "child",
      year: currentCalendarYear + 3,
      oneTimeCost: 50000,
      yearlyCost: 30000,
    },
  ]);

  const [retirementYear, setRetirementYear] = useState<number | null>(null);
  const [yearsToRetirement, setYearsToRetirement] = useState<number | null>(null);
  const [husbandRetirementAge, setHusbandRetirementAge] = useState<number | null>(
    null
  );
  const [wifeRetirementAge, setWifeRetirementAge] = useState<number | null>(null);
  const [remainingGap, setRemainingGap] = useState<number | null>(null);
  const [retirementSustainableYears, setRetirementSustainableYears] = useState<
    number | null
  >(null);
  const [husbandMoneyLastsUntilAge, setHusbandMoneyLastsUntilAge] = useState<
    number | null
  >(null);
  const [wifeMoneyLastsUntilAge, setWifeMoneyLastsUntilAge] = useState<
    number | null
  >(null);
  const [message, setMessage] = useState("");
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [hasLoadedSavedData, setHasLoadedSavedData] = useState(false);

  function formatCurrency(value: number) {
    return new Intl.NumberFormat("zh-CN", {
      style: "currency",
      currency: "CNY",
      maximumFractionDigits: 0,
    }).format(value);
  }

  function addLifeEvent(type: "house" | "child" | "marriage") {
    const newId = Date.now();

    if (type === "house") {
      setLifeEvents((prev) => [
        ...prev,
        {
          id: newId,
          type: "house",
          year: currentYear,
          downPayment: 0,
          monthlyMortgage: 0,
          mortgageYears: 30,
          interestRate: 3,
        },
      ]);
      return;
    }

    if (type === "child") {
      setLifeEvents((prev) => [
        ...prev,
        {
          id: newId,
          type: "child",
          year: currentYear,
          oneTimeCost: 0,
          yearlyCost: 0,
        },
      ]);
      return;
    }

    setLifeEvents((prev) => [
      ...prev,
      {
        id: newId,
        type: "marriage",
        year: currentYear,
        cost: 0,
      },
    ]);
  }

  function removeLifeEvent(id: number) {
    setLifeEvents((prev) => prev.filter((item) => item.id !== id));
  }

  function updateLifeEventType(
    id: number,
    nextType: "house" | "child" | "marriage"
  ) {
    setLifeEvents((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;

        if (nextType === "house") {
          return {
            id,
            type: "house",
            year: item.year,
            downPayment: 0,
            monthlyMortgage: 0,
            mortgageYears: 30,
            interestRate: 3,
          };
        }

        if (nextType === "child") {
          return {
            id,
            type: "child",
            year: item.year,
            oneTimeCost: 0,
            yearlyCost: 0,
          };
        }

        return {
          id,
          type: "marriage",
          year: item.year,
          cost: 0,
        };
      })
    );
  }

  function updateLifeEventField(
    id: number,
    field: string,
    value: string | number
  ) {
    setLifeEvents((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              [field]: value,
            }
          : item
      )
    );
  }

  function normalizeLifeEvents(events: LifeEventUI[]): LifeEvent[] {
    return events.map((event) => {
      if (event.type === "house") {
        return {
          id: event.id,
          type: "house",
          year: event.year,
          downPayment: event.downPayment,
          monthlyMortgage: event.monthlyMortgage,
          mortgageYears: event.mortgageYears,
          interestRate: event.interestRate,
        };
      }

      if (event.type === "child") {
        return {
          id: event.id,
          type: "child",
          year: event.year,
          oneTimeCost: event.oneTimeCost,
          yearlyCost: event.yearlyCost,
        };
      }

      return {
        id: event.id,
        type: "marriage",
        year: event.year,
        cost: event.cost,
      };
    });
  }

  function calculatePlan() {
    const normalizedEvents = normalizeLifeEvents(lifeEvents);

    const result = calculateRetirementPlan({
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
      lifeEvents: normalizedEvents,
    });

    setRetirementYear(result.retirementYear);
    setYearsToRetirement(result.yearsToRetirement);
    setHusbandRetirementAge(result.husbandRetirementAge);
    setWifeRetirementAge(result.wifeRetirementAge);
    setRemainingGap(result.remainingGap);
    setRetirementSustainableYears(result.retirementSustainableYears);
    setHusbandMoneyLastsUntilAge(result.husbandMoneyLastsUntilAge);
    setWifeMoneyLastsUntilAge(result.wifeMoneyLastsUntilAge);
    setMessage(result.message);
    setChartData(result.chartData);
  }

  function resetAllInputs() {
    localStorage.removeItem(STORAGE_KEY);

    setCurrentYear(currentCalendarYear);
    setHusbandAge(30);
    setWifeAge(28);
    setCurrentSavings(500000);

    setHusbandIncome(300000);
    setWifeIncome(200000);

    setMonthlyLivingExpenses(15000);
    setCurrentMonthlyMortgage(12000);
    setCurrentMortgageYearsLeft(20);

    setAnnualInterestRate(3);
    setAnnualIncomeGrowthRate(3);
    setAnnualInflationRate(2);

    setTargetRetirementSavings(5000000);
    setRetirementMonthlyExpenses(20000);

    setHusbandMonthlyPension(5000);
    setWifeMonthlyPension(4000);
    setHusbandPensionStartAge(60);
    setWifePensionStartAge(60);

    setLifeEvents([
      {
        id: 1,
        type: "marriage",
        year: currentCalendarYear + 1,
        cost: 150000,
      },
      {
        id: 2,
        type: "house",
        year: currentCalendarYear + 2,
        downPayment: 500000,
        monthlyMortgage: 12000,
        mortgageYears: 30,
        interestRate: 3.2,
      },
      {
        id: 3,
        type: "child",
        year: currentCalendarYear + 3,
        oneTimeCost: 50000,
        yearlyCost: 30000,
      },
    ]);

    setRetirementYear(null);
    setYearsToRetirement(null);
    setHusbandRetirementAge(null);
    setWifeRetirementAge(null);
    setRemainingGap(null);
    setRetirementSustainableYears(null);
    setHusbandMoneyLastsUntilAge(null);
    setWifeMoneyLastsUntilAge(null);
    setMessage("");
    setChartData([]);
  }

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
      try {
        const data = JSON.parse(saved);

        setCurrentYear(data.currentYear ?? currentCalendarYear);
        setHusbandAge(data.husbandAge ?? 30);
        setWifeAge(data.wifeAge ?? 28);
        setCurrentSavings(data.currentSavings ?? 500000);

        setHusbandIncome(data.husbandIncome ?? 300000);
        setWifeIncome(data.wifeIncome ?? 200000);

        setMonthlyLivingExpenses(data.monthlyLivingExpenses ?? 15000);
        setCurrentMonthlyMortgage(data.currentMonthlyMortgage ?? 12000);
        setCurrentMortgageYearsLeft(data.currentMortgageYearsLeft ?? 20);

        setAnnualInterestRate(data.annualInterestRate ?? 3);
        setAnnualIncomeGrowthRate(data.annualIncomeGrowthRate ?? 3);
        setAnnualInflationRate(data.annualInflationRate ?? 2);

        setTargetRetirementSavings(data.targetRetirementSavings ?? 5000000);
        setRetirementMonthlyExpenses(data.retirementMonthlyExpenses ?? 20000);

        setHusbandMonthlyPension(data.husbandMonthlyPension ?? 5000);
        setWifeMonthlyPension(data.wifeMonthlyPension ?? 4000);
        setHusbandPensionStartAge(data.husbandPensionStartAge ?? 60);
        setWifePensionStartAge(data.wifePensionStartAge ?? 60);

        if (Array.isArray(data.lifeEvents)) {
          setLifeEvents(data.lifeEvents);
        }

        setRetirementYear(data.retirementYear ?? null);
        setYearsToRetirement(data.yearsToRetirement ?? null);
        setHusbandRetirementAge(data.husbandRetirementAge ?? null);
        setWifeRetirementAge(data.wifeRetirementAge ?? null);
        setRemainingGap(data.remainingGap ?? null);
        setRetirementSustainableYears(data.retirementSustainableYears ?? null);
        setHusbandMoneyLastsUntilAge(data.husbandMoneyLastsUntilAge ?? null);
        setWifeMoneyLastsUntilAge(data.wifeMoneyLastsUntilAge ?? null);
        setMessage(data.message ?? "");
        setChartData(data.chartData ?? []);
      } catch (error) {
        console.error("读取本地保存数据失败：", error);
      }
    }

    setHasLoadedSavedData(true);
  }, [currentCalendarYear]);

  useEffect(() => {
    if (!hasLoadedSavedData) return;

    const dataToSave = {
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
      retirementYear,
      yearsToRetirement,
      husbandRetirementAge,
      wifeRetirementAge,
      remainingGap,
      retirementSustainableYears,
      husbandMoneyLastsUntilAge,
      wifeMoneyLastsUntilAge,
      message,
      chartData,
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
  }, [
    hasLoadedSavedData,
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
    retirementYear,
    yearsToRetirement,
    husbandRetirementAge,
    wifeRetirementAge,
    remainingGap,
    retirementSustainableYears,
    husbandMoneyLastsUntilAge,
    wifeMoneyLastsUntilAge,
    message,
    chartData,
  ]);

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      <div className="mx-auto max-w-7xl px-6 py-10">
        <h1 className="text-4xl font-bold">夫妻退休年份计算器</h1>
        <p className="mt-3 text-lg text-gray-600">
          根据夫妻收入、当前房贷、固定支出、人生事件、利率、收入增长率、通胀率和退休金，估算最早退休年份，并判断退休后资金能支撑多久。
        </p>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-semibold">输入信息</h2>
              <button
                type="button"
                onClick={resetAllInputs}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50"
              >
                重置全部
              </button>
            </div>

            <div className="mt-6 space-y-4">
              <InputField
                label="当前年份"
                value={currentYear}
                onChange={setCurrentYear}
              />

              <InputField
                label="丈夫当前年龄"
                value={husbandAge}
                onChange={setHusbandAge}
              />

              <InputField
                label="妻子当前年龄"
                value={wifeAge}
                onChange={setWifeAge}
              />

              <InputField
                label="当前存款（人民币）"
                value={currentSavings}
                onChange={setCurrentSavings}
              />

              <InputField
                label="丈夫年收入（人民币）"
                value={husbandIncome}
                onChange={setHusbandIncome}
              />

              <InputField
                label="妻子年收入（人民币）"
                value={wifeIncome}
                onChange={setWifeIncome}
              />

              <InputField
                label="每月固定支出（人民币）"
                value={monthlyLivingExpenses}
                onChange={setMonthlyLivingExpenses}
              />

              <div className="rounded-2xl border border-gray-200 p-4">
                <h3 className="text-lg font-semibold">当前正在还的房贷</h3>

                <div className="mt-3 space-y-3">
                  <InputField
                    label="当前每月房贷（人民币）"
                    value={currentMonthlyMortgage}
                    onChange={setCurrentMonthlyMortgage}
                  />

                  <InputField
                    label="当前房贷剩余年限"
                    value={currentMortgageYearsLeft}
                    onChange={setCurrentMortgageYearsLeft}
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  年化存款利率（%）
                </label>
                <input
                  type="number"
                  value={annualInterestRate}
                  onChange={(e) => setAnnualInterestRate(Number(e.target.value))}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-gray-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  年收入增长率（%）
                </label>
                <input
                  type="number"
                  value={annualIncomeGrowthRate}
                  onChange={(e) =>
                    setAnnualIncomeGrowthRate(Number(e.target.value))
                  }
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-gray-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  年通胀率（%）
                </label>
                <input
                  type="number"
                  value={annualInflationRate}
                  onChange={(e) => setAnnualInflationRate(Number(e.target.value))}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-gray-500"
                />
              </div>

              <InputField
                label="目标退休存款（人民币）"
                value={targetRetirementSavings}
                onChange={setTargetRetirementSavings}
              />

              <InputField
                label="退休后每月开支（人民币）"
                value={retirementMonthlyExpenses}
                onChange={setRetirementMonthlyExpenses}
              />

              <div className="rounded-2xl border border-gray-200 p-4">
                <h3 className="text-lg font-semibold">退休后收入</h3>

                <div className="mt-3 space-y-3">
                  <InputField
                    label="丈夫每月退休金（人民币）"
                    value={husbandMonthlyPension}
                    onChange={setHusbandMonthlyPension}
                  />

                  <InputField
                    label="妻子每月退休金（人民币）"
                    value={wifeMonthlyPension}
                    onChange={setWifeMonthlyPension}
                  />

                  <InputField
                    label="丈夫开始领取退休金年龄"
                    value={husbandPensionStartAge}
                    onChange={setHusbandPensionStartAge}
                  />

                  <InputField
                    label="妻子开始领取退休金年龄"
                    value={wifePensionStartAge}
                    onChange={setWifePensionStartAge}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-gray-200 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">未来人生事件</h3>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => addLifeEvent("marriage")}
                      className="rounded-lg border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50"
                    >
                      加结婚
                    </button>
                    <button
                      type="button"
                      onClick={() => addLifeEvent("house")}
                      className="rounded-lg border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50"
                    >
                      加买房
                    </button>
                    <button
                      type="button"
                      onClick={() => addLifeEvent("child")}
                      className="rounded-lg border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50"
                    >
                      加生孩子
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-4">
                  {lifeEvents.map((item, index) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-gray-200 p-4"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <h4 className="font-medium">事件 {index + 1}</h4>
                        <button
                          type="button"
                          onClick={() => removeLifeEvent(item.id)}
                          className="rounded-lg border border-red-200 px-3 py-1 text-sm text-red-600 hover:bg-red-50"
                        >
                          删除
                        </button>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <label className="mb-2 block text-sm font-medium">
                            分类
                          </label>
                          <select
                            value={item.type}
                            onChange={(e) =>
                              updateLifeEventType(
                                item.id,
                                e.target.value as "house" | "child" | "marriage"
                              )
                            }
                            className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-gray-500"
                          >
                            <option value="marriage">结婚</option>
                            <option value="house">买房</option>
                            <option value="child">生孩子</option>
                          </select>
                        </div>

                        <InputField
                          label="年份"
                          value={item.year}
                          onChange={(value) =>
                            updateLifeEventField(item.id, "year", value)
                          }
                        />

                        {item.type === "marriage" && (
                          <InputField
                            label="金额（人民币）"
                            value={item.cost}
                            onChange={(value) =>
                              updateLifeEventField(item.id, "cost", value)
                            }
                          />
                        )}

                        {item.type === "house" && (
                          <>
                            <InputField
                              label="首付（人民币）"
                              value={item.downPayment}
                              onChange={(value) =>
                                updateLifeEventField(item.id, "downPayment", value)
                              }
                            />
                            <InputField
                              label="每月房贷（人民币）"
                              value={item.monthlyMortgage}
                              onChange={(value) =>
                                updateLifeEventField(
                                  item.id,
                                  "monthlyMortgage",
                                  value
                                )
                              }
                            />
                            <InputField
                              label="房贷年限"
                              value={item.mortgageYears}
                              onChange={(value) =>
                                updateLifeEventField(item.id, "mortgageYears", value)
                              }
                            />

                            <div>
                              <label className="mb-2 block text-sm font-medium">
                                房贷利率（%）
                              </label>
                              <input
                                type="number"
                                value={item.interestRate}
                                onChange={(e) =>
                                  updateLifeEventField(
                                    item.id,
                                    "interestRate",
                                    Number(e.target.value)
                                  )
                                }
                                className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-gray-500"
                              />
                            </div>
                          </>
                        )}

                        {item.type === "child" && (
                          <>
                            <InputField
                              label="一次性费用（人民币）"
                              value={item.oneTimeCost}
                              onChange={(value) =>
                                updateLifeEventField(item.id, "oneTimeCost", value)
                              }
                            />
                            <InputField
                              label="后续每年新增费用（人民币）"
                              value={item.yearlyCost}
                              onChange={(value) =>
                                updateLifeEventField(item.id, "yearlyCost", value)
                              }
                            />
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={calculatePlan}
                className="mt-4 w-full rounded-xl bg-gray-900 px-4 py-3 text-white transition hover:opacity-90"
              >
                开始计算
              </button>
            </div>
          </section>

          <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
            <h2 className="text-2xl font-semibold">计算结果</h2>

            <div className="mt-6 space-y-4">
              <div className="rounded-xl bg-gray-50 p-4">
                <p className="text-sm text-gray-500">预计退休年份</p>
                <p className="mt-1 text-2xl font-bold">
                  {retirementYear !== null ? `${retirementYear} 年` : "--"}
                </p>
              </div>

              <div className="rounded-xl bg-gray-50 p-4">
                <p className="text-sm text-gray-500">距离退休还有</p>
                <p className="mt-1 text-2xl font-bold">
                  {yearsToRetirement !== null ? `${yearsToRetirement} 年` : "--"}
                </p>
              </div>

              <div className="rounded-xl bg-gray-50 p-4">
                <p className="text-sm text-gray-500">丈夫退休年龄</p>
                <p className="mt-1 text-2xl font-bold">
                  {husbandRetirementAge !== null
                    ? `${husbandRetirementAge} 岁`
                    : "--"}
                </p>
              </div>

              <div className="rounded-xl bg-gray-50 p-4">
                <p className="text-sm text-gray-500">妻子退休年龄</p>
                <p className="mt-1 text-2xl font-bold">
                  {wifeRetirementAge !== null ? `${wifeRetirementAge} 岁` : "--"}
                </p>
              </div>

              <div className="rounded-xl bg-gray-50 p-4">
                <p className="text-sm text-gray-500">退休后资金可支撑</p>
                <p className="mt-1 text-2xl font-bold">
                  {retirementSustainableYears !== null
                    ? `${retirementSustainableYears} 年`
                    : "--"}
                </p>
              </div>

              <div className="rounded-xl bg-gray-50 p-4">
                <p className="text-sm text-gray-500">丈夫资金预计可支撑到</p>
                <p className="mt-1 text-2xl font-bold">
                  {husbandMoneyLastsUntilAge !== null
                    ? `${husbandMoneyLastsUntilAge} 岁`
                    : "--"}
                </p>
              </div>

              <div className="rounded-xl bg-gray-50 p-4">
                <p className="text-sm text-gray-500">妻子资金预计可支撑到</p>
                <p className="mt-1 text-2xl font-bold">
                  {wifeMoneyLastsUntilAge !== null
                    ? `${wifeMoneyLastsUntilAge} 岁`
                    : "--"}
                </p>
              </div>

              <div className="rounded-xl bg-gray-50 p-4">
                <p className="text-sm text-gray-500">目标退休存款</p>
                <p className="mt-1 text-2xl font-bold">
                  {formatCurrency(targetRetirementSavings)}
                </p>
              </div>

              <div className="rounded-xl bg-gray-50 p-4">
                <p className="text-sm text-gray-500">退休后每月开支</p>
                <p className="mt-1 text-2xl font-bold">
                  {formatCurrency(retirementMonthlyExpenses)}
                </p>
              </div>

              <div className="rounded-xl bg-gray-50 p-4">
                <p className="text-sm text-gray-500">当前每月房贷</p>
                <p className="mt-1 text-2xl font-bold">
                  {formatCurrency(currentMonthlyMortgage)}
                </p>
              </div>

              <div className="rounded-xl bg-gray-50 p-4">
                <p className="text-sm text-gray-500">距离目标还差</p>
                <p className="mt-1 text-2xl font-bold">
                  {remainingGap !== null ? formatCurrency(remainingGap) : "--"}
                </p>
              </div>

              <div className="rounded-xl bg-blue-50 p-4">
                <p className="text-sm text-gray-500">状态</p>
                <p className="mt-1 text-base font-medium">
                  {message || "尚未计算。"}
                </p>
              </div>

              <div className="rounded-xl bg-gray-50 p-4">
                <p className="mb-2 text-sm text-gray-500">资产增长趋势</p>

                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <ReferenceLine
                        y={targetRetirementSavings}
                        stroke="red"
                        strokeDasharray="4 4"
                      />
                      <XAxis dataKey="year" />
                      <YAxis
                        tickFormatter={(value) =>
                          `${Math.round(value / 10000)}万`
                        }
                      />
                      <Tooltip
                        formatter={(value) =>
                          typeof value === "number" ? formatCurrency(value) : value
                        }
                      />
                      <Line
                        type="monotone"
                        dataKey="savings"
                        stroke="#111"
                        strokeWidth={2}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
# Scenario Analysis Example

## User Request

```
Create a scenario analysis for a product launch with three scenarios (Base, Optimistic, Pessimistic):
- Base case: 10,000 units at $50/unit, 40% margin
- Optimistic: 15,000 units at $55/unit, 45% margin
- Pessimistic: 5,000 units at $45/unit, 35% margin
Include revenue, costs, and profit calculations for each scenario.
```

## Requirements Addressed

- **5.1**: Create scenario table with scenario names and variable columns
- **5.2**: Implement Excel data validation dropdowns for scenario selection
- **5.3**: Create linked formulas that update based on selected scenario

## Expected Office.js Code Output

```javascript
await Excel.run(async (context) => {
  const sheet = context.workbook.worksheets.getActiveWorksheet();
  
  // Title
  sheet.getRange('A1').values = [['Product Launch Scenario Analysis']];
  sheet.getRange('A1').format.font.bold = true;
  sheet.getRange('A1').format.font.size = 14;
  
  // Scenario Assumptions Table
  sheet.getRange('A3').values = [['Scenario Assumptions']];
  sheet.getRange('A3').format.font.bold = true;
  
  sheet.getRange('A4:D4').values = [['Scenario', 'Units Sold', 'Price per Unit', 'Gross Margin %']];
  sheet.getRange('A4:D4').format.font.bold = true;
  sheet.getRange('A4:D4').format.fill.color = '#4472C4';
  sheet.getRange('A4:D4').format.font.color = 'white';
  
  // Scenario data
  sheet.getRange('A5').values = [['Pessimistic']];
  sheet.getRange('B5').values = [[5000]];
  sheet.getRange('C5').values = [[45]];
  sheet.getRange('D5').values = [[0.35]];
  
  sheet.getRange('A6').values = [['Base']];
  sheet.getRange('B6').values = [[10000]];
  sheet.getRange('C6').values = [[50]];
  sheet.getRange('D6').values = [[0.40]];
  
  sheet.getRange('A7').values = [['Optimistic']];
  sheet.getRange('B7').values = [[15000]];
  sheet.getRange('C7').values = [[55]];
  sheet.getRange('D7').values = [[0.45]];
  
  // Format numbers
  sheet.getRange('B5:B7').numberFormat = [['#,##0']];
  sheet.getRange('C5:C7').numberFormat = [['$#,##0']];
  sheet.getRange('D5:D7').numberFormat = [['0%']];
  
  // Scenario Selector with Data Validation
  sheet.getRange('A9').values = [['Select Scenario:']];
  sheet.getRange('A9').format.font.bold = true;
  sheet.getRange('B9').values = [['Base']];
  
  // Add data validation dropdown
  const validationRule = {
    rule: {
      list: {
        inCellDropDown: true,
        source: 'Pessimistic,Base,Optimistic'
      }
    }
  };
  sheet.getRange('B9').dataValidation.rule = validationRule.rule;
  sheet.getRange('B9').format.fill.color = '#FFF2CC';
  
  // Results Section
  sheet.getRange('A11').values = [['Financial Results']];
  sheet.getRange('A11').format.font.bold = true;
  
  sheet.getRange('A12:B12').values = [['Metric', 'Value']];
  sheet.getRange('A12:B12').format.font.bold = true;
  sheet.getRange('A12:B12').format.fill.color = '#4472C4';
  sheet.getRange('A12:B12').format.font.color = 'white';
  
  // Units Sold (lookup based on selected scenario)
  sheet.getRange('A13').values = [['Units Sold']];
  sheet.getRange('B13').formulas = [['=XLOOKUP($B$9,$A$5:$A$7,$B$5:$B$7)']];
  
  // Price per Unit
  sheet.getRange('A14').values = [['Price per Unit']];
  sheet.getRange('B14').formulas = [['=XLOOKUP($B$9,$A$5:$A$7,$C$5:$C$7)']];
  
  // Gross Margin %
  sheet.getRange('A15').values = [['Gross Margin %']];
  sheet.getRange('B15').formulas = [['=XLOOKUP($B$9,$A$5:$A$7,$D$5:$D$7)']];
  
  // Revenue
  sheet.getRange('A17').values = [['Revenue']];
  sheet.getRange('B17').formulas = [['=B13*B14']];
  sheet.getRange('B17').format.font.bold = true;
  
  // Cost of Goods Sold
  sheet.getRange('A18').values = [['Cost of Goods Sold']];
  sheet.getRange('B18').formulas = [['=B17*(1-B15)']];
  
  // Gross Profit
  sheet.getRange('A19').values = [['Gross Profit']];
  sheet.getRange('B19').formulas = [['=B17-B18']];
  sheet.getRange('B19').format.font.bold = true;
  sheet.getRange('B19').format.fill.color = '#FFD966';
  
  // Scenario Comparison Table
  sheet.getRange('A21').values = [['Scenario Comparison']];
  sheet.getRange('A21').format.font.bold = true;
  
  sheet.getRange('A22:D22').values = [['Metric', 'Pessimistic', 'Base', 'Optimistic']];
  sheet.getRange('A22:D22').format.font.bold = true;
  sheet.getRange('A22:D22').format.fill.color = '#4472C4';
  sheet.getRange('A22:D22').format.font.color = 'white';
  
  // Revenue comparison
  sheet.getRange('A23').values = [['Revenue']];
  sheet.getRange('B23').formulas = [['=B5*C5']];
  sheet.getRange('C23').formulas = [['=B6*C6']];
  sheet.getRange('D23').formulas = [['=B7*C7']];
  
  // Gross Profit comparison
  sheet.getRange('A24').values = [['Gross Profit']];
  sheet.getRange('B24').formulas = [['=B23*D5']];
  sheet.getRange('C24').formulas = [['=C23*D6']];
  sheet.getRange('D24').formulas = [['=D23*D7']];
  
  // Variance from Base
  sheet.getRange('A25').values = [['Variance from Base']];
  sheet.getRange('B25').formulas = [['=B24-C24']];
  sheet.getRange('C25').values = [[0]];
  sheet.getRange('D25').formulas = [['=D24-C24']];
  
  // Format currency
  sheet.getRange('B13').numberFormat = [['#,##0']];
  sheet.getRange('B14').numberFormat = [['$#,##0']];
  sheet.getRange('B15').numberFormat = [['0%']];
  sheet.getRange('B17:B19').numberFormat = [['$#,##0']];
  sheet.getRange('B23:D25').numberFormat = [['$#,##0']];
  
  // Add borders
  sheet.getRange('A3:D7').format.borders.getItem('InsideHorizontal').style = 'Continuous';
  sheet.getRange('A3:D7').format.borders.getItem('InsideVertical').style = 'Continuous';
  sheet.getRange('A11:B19').format.borders.getItem('InsideHorizontal').style = 'Continuous';
  sheet.getRange('A21:D25').format.borders.getItem('InsideHorizontal').style = 'Continuous';
  sheet.getRange('A21:D25').format.borders.getItem('InsideVertical').style = 'Continuous';
  
  // Auto-fit columns
  sheet.getRange('A:D').format.autofitColumns();
  
  await context.sync();
});
```

## Expected Excel Output Structure

### Scenario Assumptions
| Scenario | Units Sold | Price per Unit | Gross Margin % |
|----------|-----------|----------------|----------------|
| Pessimistic | 5,000 | $45 | 35% |
| Base | 10,000 | $50 | 40% |
| Optimistic | 15,000 | $55 | 45% |

### Scenario Selector
| | |
|---|---|
| **Select Scenario:** | Base ▼ |

### Financial Results (Base Scenario Selected)
| Metric | Value |
|--------|-------|
| Units Sold | 10,000 |
| Price per Unit | $50 |
| Gross Margin % | 40% |
| | |
| **Revenue** | **$500,000** |
| Cost of Goods Sold | $300,000 |
| **Gross Profit** | **$200,000** |

### Scenario Comparison
| Metric | Pessimistic | Base | Optimistic |
|--------|-------------|------|------------|
| **Revenue** | $225,000 | $500,000 | $825,000 |
| **Gross Profit** | $78,750 | $200,000 | $371,250 |
| **Variance from Base** | ($121,250) | $0 | $171,250 |

## Key Features

1. **Interactive Dropdown**: Users can select different scenarios from a dropdown in cell B9
2. **Dynamic Calculations**: All results update automatically when scenario changes
3. **XLOOKUP Function**: Uses Excel's XLOOKUP to retrieve scenario-specific values
4. **Comparison Table**: Shows all three scenarios side-by-side for easy comparison
5. **Variance Analysis**: Calculates difference from base case for each scenario

## Usage Notes

1. The dropdown uses Excel's data validation feature with in-cell dropdown
2. XLOOKUP function searches for the selected scenario and returns corresponding values
3. All financial calculations are linked to the scenario selector
4. The comparison table provides a static view of all scenarios simultaneously

## Interactive Behavior

When user changes the dropdown from "Base" to "Optimistic":
- Units Sold updates to 15,000
- Price per Unit updates to $55
- Gross Margin % updates to 45%
- Revenue recalculates to $825,000
- Gross Profit recalculates to $371,250

## Variations

Users can request modifications such as:
- "Add more scenarios (e.g., Worst Case, Best Case)"
- "Include additional variables (marketing spend, conversion rate)"
- "Add a chart showing profit across scenarios"
- "Create a two-way scenario analysis with multiple variables"
- "Add probability weights to calculate expected value"

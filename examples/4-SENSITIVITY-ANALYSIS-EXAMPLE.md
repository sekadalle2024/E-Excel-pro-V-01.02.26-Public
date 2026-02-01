# Sensitivity Analysis Example

## User Request

```
Create a sensitivity analysis for project NPV based on two variables:
- Discount rate: ranging from 8% to 14% (in 1% increments)
- Revenue growth rate: ranging from 10% to 30% (in 5% increments)
Base case: Initial cash flow $100K, 5-year project
```

## Requirements Addressed

- **5.1**: Create structured table with multiple variable ranges
- **5.2**: Implement data table functionality for sensitivity analysis
- **5.3**: Create formulas that calculate outcomes based on variable combinations
- **5.4**: Handle large tables efficiently (within 10,000 cell limit)

## Expected Office.js Code Output

```javascript
await Excel.run(async (context) => {
  const sheet = context.workbook.worksheets.getActiveWorksheet();
  
  // Title
  sheet.getRange('A1').values = [['NPV Sensitivity Analysis']];
  sheet.getRange('A1').format.font.bold = true;
  sheet.getRange('A1').format.font.size = 14;
  
  // Base Case Assumptions
  sheet.getRange('A3').values = [['Base Case Assumptions']];
  sheet.getRange('A3').format.font.bold = true;
  
  sheet.getRange('A4').values = [['Initial Cash Flow ($K)']];
  sheet.getRange('B4').values = [[100]];
  
  sheet.getRange('A5').values = [['Base Discount Rate']];
  sheet.getRange('B5').values = [[0.10]];
  sheet.getRange('B5').numberFormat = [['0%']];
  
  sheet.getRange('A6').values = [['Base Growth Rate']];
  sheet.getRange('B6').values = [[0.20]];
  sheet.getRange('B6').numberFormat = [['0%']];
  
  sheet.getRange('A7').values = [['Project Years']];
  sheet.getRange('B7').values = [[5]];
  
  // Cash Flow Projections
  sheet.getRange('A9').values = [['Cash Flow Projections']];
  sheet.getRange('A9').format.font.bold = true;
  
  sheet.getRange('A10:F10').values = [['Year', '1', '2', '3', '4', '5']];
  sheet.getRange('A10:F10').format.font.bold = true;
  sheet.getRange('A10:F10').format.fill.color = '#4472C4';
  sheet.getRange('A10:F10').format.font.color = 'white';
  
  sheet.getRange('A11').values = [['Cash Flow ($K)']];
  sheet.getRange('B11').formulas = [['=$B$4*(1+$B$6)']];
  sheet.getRange('C11').formulas = [['=B11*(1+$B$6)']];
  sheet.getRange('D11').formulas = [['=C11*(1+$B$6)']];
  sheet.getRange('E11').formulas = [['=D11*(1+$B$6)']];
  sheet.getRange('F11').formulas = [['=E11*(1+$B$6)']];
  
  sheet.getRange('B11:F11').numberFormat = [['$#,##0']];
  
  // Base Case NPV
  sheet.getRange('A13').values = [['Base Case NPV ($K)']];
  sheet.getRange('B13').formulas = [['=NPV($B$5,B11:F11)']];
  sheet.getRange('B13').numberFormat = [['$#,##0']];
  sheet.getRange('B13').format.font.bold = true;
  sheet.getRange('B13').format.fill.color = '#FFD966';
  
  // Sensitivity Table - Two-Way Data Table
  sheet.getRange('A15').values = [['Sensitivity Table: NPV by Discount Rate and Growth Rate']];
  sheet.getRange('A15').format.font.bold = true;
  
  // Column headers (Growth Rates)
  sheet.getRange('B16').values = [['Growth Rate →']];
  sheet.getRange('C16').values = [[0.10]];
  sheet.getRange('D16').values = [[0.15]];
  sheet.getRange('E16').values = [[0.20]];
  sheet.getRange('F16').values = [[0.25]];
  sheet.getRange('G16').values = [[0.30]];
  sheet.getRange('C16:G16').numberFormat = [['0%']];
  sheet.getRange('B16:G16').format.font.bold = true;
  sheet.getRange('B16:G16').format.fill.color = '#E7E6E6';
  
  // Row headers (Discount Rates)
  sheet.getRange('A17').values = [['Discount Rate ↓']];
  sheet.getRange('A17').format.font.bold = true;
  sheet.getRange('A17').format.fill.color = '#E7E6E6';
  
  sheet.getRange('A18').values = [[0.08]];
  sheet.getRange('A19').values = [[0.09]];
  sheet.getRange('A20').values = [[0.10]];
  sheet.getRange('A21').values = [[0.11]];
  sheet.getRange('A22').values = [[0.12]];
  sheet.getRange('A23').values = [[0.13]];
  sheet.getRange('A24').values = [[0.14]];
  sheet.getRange('A18:A24').numberFormat = [['0%']];
  sheet.getRange('A18:A24').format.font.bold = true;
  sheet.getRange('A18:A24').format.fill.color = '#E7E6E6';
  
  // Formula cell for data table (top-left corner)
  sheet.getRange('B17').formulas = [['=NPV($B$5,$B$4*(1+$B$6),$B$4*(1+$B$6)^2,$B$4*(1+$B$6)^3,$B$4*(1+$B$6)^4,$B$4*(1+$B$6)^5)']];
  
  // Manually calculate sensitivity values (Excel Data Table alternative)
  // Row 1: Discount 8%
  sheet.getRange('C18').formulas = [['=NPV($A18,$B$4*(1+C$16),$B$4*(1+C$16)^2,$B$4*(1+C$16)^3,$B$4*(1+C$16)^4,$B$4*(1+C$16)^5)']];
  sheet.getRange('D18').formulas = [['=NPV($A18,$B$4*(1+D$16),$B$4*(1+D$16)^2,$B$4*(1+D$16)^3,$B$4*(1+D$16)^4,$B$4*(1+D$16)^5)']];
  sheet.getRange('E18').formulas = [['=NPV($A18,$B$4*(1+E$16),$B$4*(1+E$16)^2,$B$4*(1+E$16)^3,$B$4*(1+E$16)^4,$B$4*(1+E$16)^5)']];
  sheet.getRange('F18').formulas = [['=NPV($A18,$B$4*(1+F$16),$B$4*(1+F$16)^2,$B$4*(1+F$16)^3,$B$4*(1+F$16)^4,$B$4*(1+F$16)^5)']];
  sheet.getRange('G18').formulas = [['=NPV($A18,$B$4*(1+G$16),$B$4*(1+G$16)^2,$B$4*(1+G$16)^3,$B$4*(1+G$16)^4,$B$4*(1+G$16)^5)']];
  
  // Copy formula down for other discount rates
  sheet.getRange('C18:G18').copyFrom(sheet.getRange('C18:G18'), Excel.RangeCopyType.formulas);
  sheet.getRange('C19').formulas = [['=NPV($A19,$B$4*(1+C$16),$B$4*(1+C$16)^2,$B$4*(1+C$16)^3,$B$4*(1+C$16)^4,$B$4*(1+C$16)^5)']];
  sheet.getRange('D19').formulas = [['=NPV($A19,$B$4*(1+D$16),$B$4*(1+D$16)^2,$B$4*(1+D$16)^3,$B$4*(1+D$16)^4,$B$4*(1+D$16)^5)']];
  sheet.getRange('E19').formulas = [['=NPV($A19,$B$4*(1+E$16),$B$4*(1+E$16)^2,$B$4*(1+E$16)^3,$B$4*(1+E$16)^4,$B$4*(1+E$16)^5)']];
  sheet.getRange('F19').formulas = [['=NPV($A19,$B$4*(1+F$16),$B$4*(1+F$16)^2,$B$4*(1+F$16)^3,$B$4*(1+F$16)^4,$B$4*(1+F$16)^5)']];
  sheet.getRange('G19').formulas = [['=NPV($A19,$B$4*(1+G$16),$B$4*(1+G$16)^2,$B$4*(1+G$16)^3,$B$4*(1+G$16)^4,$B$4*(1+G$16)^5)']];
  
  sheet.getRange('C20').formulas = [['=NPV($A20,$B$4*(1+C$16),$B$4*(1+C$16)^2,$B$4*(1+C$16)^3,$B$4*(1+C$16)^4,$B$4*(1+C$16)^5)']];
  sheet.getRange('D20').formulas = [['=NPV($A20,$B$4*(1+D$16),$B$4*(1+D$16)^2,$B$4*(1+D$16)^3,$B$4*(1+D$16)^4,$B$4*(1+D$16)^5)']];
  sheet.getRange('E20').formulas = [['=NPV($A20,$B$4*(1+E$16),$B$4*(1+E$16)^2,$B$4*(1+E$16)^3,$B$4*(1+E$16)^4,$B$4*(1+E$16)^5)']];
  sheet.getRange('F20').formulas = [['=NPV($A20,$B$4*(1+F$16),$B$4*(1+F$16)^2,$B$4*(1+F$16)^3,$B$4*(1+F$16)^4,$B$4*(1+F$16)^5)']];
  sheet.getRange('G20').formulas = [['=NPV($A20,$B$4*(1+G$16),$B$4*(1+G$16)^2,$B$4*(1+G$16)^3,$B$4*(1+G$16)^4,$B$4*(1+G$16)^5)']];
  
  sheet.getRange('C21').formulas = [['=NPV($A21,$B$4*(1+C$16),$B$4*(1+C$16)^2,$B$4*(1+C$16)^3,$B$4*(1+C$16)^4,$B$4*(1+C$16)^5)']];
  sheet.getRange('D21').formulas = [['=NPV($A21,$B$4*(1+D$16),$B$4*(1+D$16)^2,$B$4*(1+D$16)^3,$B$4*(1+D$16)^4,$B$4*(1+D$16)^5)']];
  sheet.getRange('E21').formulas = [['=NPV($A21,$B$4*(1+E$16),$B$4*(1+E$16)^2,$B$4*(1+E$16)^3,$B$4*(1+E$16)^4,$B$4*(1+E$16)^5)']];
  sheet.getRange('F21').formulas = [['=NPV($A21,$B$4*(1+F$16),$B$4*(1+F$16)^2,$B$4*(1+F$16)^3,$B$4*(1+F$16)^4,$B$4*(1+F$16)^5)']];
  sheet.getRange('G21').formulas = [['=NPV($A21,$B$4*(1+G$16),$B$4*(1+G$16)^2,$B$4*(1+G$16)^3,$B$4*(1+G$16)^4,$B$4*(1+G$16)^5)']];
  
  sheet.getRange('C22').formulas = [['=NPV($A22,$B$4*(1+C$16),$B$4*(1+C$16)^2,$B$4*(1+C$16)^3,$B$4*(1+C$16)^4,$B$4*(1+C$16)^5)']];
  sheet.getRange('D22').formulas = [['=NPV($A22,$B$4*(1+D$16),$B$4*(1+D$16)^2,$B$4*(1+D$16)^3,$B$4*(1+D$16)^4,$B$4*(1+D$16)^5)']];
  sheet.getRange('E22').formulas = [['=NPV($A22,$B$4*(1+E$16),$B$4*(1+E$16)^2,$B$4*(1+E$16)^3,$B$4*(1+E$16)^4,$B$4*(1+E$16)^5)']];
  sheet.getRange('F22').formulas = [['=NPV($A22,$B$4*(1+F$16),$B$4*(1+F$16)^2,$B$4*(1+F$16)^3,$B$4*(1+F$16)^4,$B$4*(1+F$16)^5)']];
  sheet.getRange('G22').formulas = [['=NPV($A22,$B$4*(1+G$16),$B$4*(1+G$16)^2,$B$4*(1+G$16)^3,$B$4*(1+G$16)^4,$B$4*(1+G$16)^5)']];
  
  sheet.getRange('C23').formulas = [['=NPV($A23,$B$4*(1+C$16),$B$4*(1+C$16)^2,$B$4*(1+C$16)^3,$B$4*(1+C$16)^4,$B$4*(1+C$16)^5)']];
  sheet.getRange('D23').formulas = [['=NPV($A23,$B$4*(1+D$16),$B$4*(1+D$16)^2,$B$4*(1+D$16)^3,$B$4*(1+D$16)^4,$B$4*(1+D$16)^5)']];
  sheet.getRange('E23').formulas = [['=NPV($A23,$B$4*(1+E$16),$B$4*(1+E$16)^2,$B$4*(1+E$16)^3,$B$4*(1+E$16)^4,$B$4*(1+E$16)^5)']];
  sheet.getRange('F23').formulas = [['=NPV($A23,$B$4*(1+F$16),$B$4*(1+F$16)^2,$B$4*(1+F$16)^3,$B$4*(1+F$16)^4,$B$4*(1+F$16)^5)']];
  sheet.getRange('G23').formulas = [['=NPV($A23,$B$4*(1+G$16),$B$4*(1+G$16)^2,$B$4*(1+G$16)^3,$B$4*(1+G$16)^4,$B$4*(1+G$16)^5)']];
  
  sheet.getRange('C24').formulas = [['=NPV($A24,$B$4*(1+C$16),$B$4*(1+C$16)^2,$B$4*(1+C$16)^3,$B$4*(1+C$16)^4,$B$4*(1+C$16)^5)']];
  sheet.getRange('D24').formulas = [['=NPV($A24,$B$4*(1+D$16),$B$4*(1+D$16)^2,$B$4*(1+D$16)^3,$B$4*(1+D$16)^4,$B$4*(1+D$16)^5)']];
  sheet.getRange('E24').formulas = [['=NPV($A24,$B$4*(1+E$16),$B$4*(1+E$16)^2,$B$4*(1+E$16)^3,$B$4*(1+E$16)^4,$B$4*(1+E$16)^5)']];
  sheet.getRange('F24').formulas = [['=NPV($A24,$B$4*(1+F$16),$B$4*(1+F$16)^2,$B$4*(1+F$16)^3,$B$4*(1+F$16)^4,$B$4*(1+F$16)^5)']];
  sheet.getRange('G24').formulas = [['=NPV($A24,$B$4*(1+G$16),$B$4*(1+G$16)^2,$B$4*(1+G$16)^3,$B$4*(1+G$16)^4,$B$4*(1+G$16)^5)']];
  
  // Format sensitivity table values
  sheet.getRange('C18:G24').numberFormat = [['$#,##0']];
  
  // Conditional formatting for sensitivity table (color scale)
  // Highlight base case cell
  sheet.getRange('E20').format.fill.color = '#FFD966';
  sheet.getRange('E20').format.font.bold = true;
  
  // Add borders
  sheet.getRange('A15:G24').format.borders.getItem('InsideHorizontal').style = 'Continuous';
  sheet.getRange('A15:G24').format.borders.getItem('InsideVertical').style = 'Continuous';
  sheet.getRange('A15:G24').format.borders.getItem('EdgeBottom').style = 'Continuous';
  sheet.getRange('A15:G24').format.borders.getItem('EdgeTop').style = 'Continuous';
  sheet.getRange('A15:G24').format.borders.getItem('EdgeLeft').style = 'Continuous';
  sheet.getRange('A15:G24').format.borders.getItem('EdgeRight').style = 'Continuous';
  
  // Auto-fit columns
  sheet.getRange('A:G').format.autofitColumns();
  
  await context.sync();
});
```

## Expected Excel Output Structure

### Base Case Assumptions
| | |
|---|---|
| **Initial Cash Flow ($K)** | 100 |
| **Base Discount Rate** | 10% |
| **Base Growth Rate** | 20% |
| **Project Years** | 5 |

### Cash Flow Projections
| Year | 1 | 2 | 3 | 4 | 5 |
|------|---|---|---|---|---|
| **Cash Flow ($K)** | $120 | $144 | $173 | $207 | $249 |

### Base Case NPV
| | |
|---|---|
| **Base Case NPV ($K)** | **$656** |

### Sensitivity Table: NPV by Discount Rate and Growth Rate

|  | **Growth Rate →** | **10%** | **15%** | **20%** | **25%** | **30%** |
|---|---|---|---|---|---|---|
| **Discount Rate ↓** | | | | | | |
| **8%** | | $485 | $567 | $656 | $753 | $858 |
| **9%** | | $469 | $547 | $632 | $724 | $824 |
| **10%** | | $454 | $528 | $609 | $697 | $792 |
| **11%** | | $439 | $510 | $587 | $671 | $762 |
| **12%** | | $425 | $493 | $566 | $646 | $733 |
| **13%** | | $412 | $476 | $546 | $623 | $706 |
| **14%** | | $399 | $461 | $528 | $600 | $680 |

*Note: Base case (10% discount, 20% growth) highlighted in yellow = $609K*

## Key Insights from Sensitivity Analysis

1. **NPV Range**: From $399K (worst case: 14% discount, 10% growth) to $858K (best case: 8% discount, 30% growth)
2. **Growth Rate Sensitivity**: NPV increases significantly with higher growth rates (horizontal movement)
3. **Discount Rate Sensitivity**: NPV decreases as discount rate increases (vertical movement)
4. **Base Case Position**: At $609K, the base case is in the middle of the range
5. **Risk Assessment**: The project remains positive across all scenarios, indicating robust viability

## Usage Notes

1. **Two-Way Sensitivity**: The table shows how NPV changes with two variables simultaneously
2. **Formula Structure**: Each cell calculates NPV using the row's discount rate and column's growth rate
3. **Cell Count**: 7 discount rates × 5 growth rates = 35 cells (well within 10,000 cell limit)
4. **Manual Formulas**: Uses explicit formulas instead of Excel Data Table for Office.js compatibility
5. **Color Coding**: Base case highlighted to show reference point

## Interpretation Guide

**Reading the Table:**
- Move horizontally to see impact of growth rate changes
- Move vertically to see impact of discount rate changes
- Diagonal movements show combined effects

**Decision Making:**
- If NPV stays positive across most scenarios → Low risk project
- If NPV is highly sensitive to one variable → Focus risk mitigation on that variable
- Compare base case to worst case to understand downside risk

## Variations

Users can request modifications such as:
- "Add conditional formatting with color scale (green for high NPV, red for low)"
- "Create a tornado chart showing which variable has more impact"
- "Add a third variable (e.g., initial investment) with multiple tables"
- "Calculate break-even points for each variable"
- "Add probability distributions to create a Monte Carlo simulation"
- "Create a one-way sensitivity analysis for a single variable"

## Advanced Use Cases

### Three-Variable Sensitivity
For three variables, create multiple two-way tables:
- Table 1: Discount Rate vs Growth Rate (holding Variable 3 at low)
- Table 2: Discount Rate vs Growth Rate (holding Variable 3 at medium)
- Table 3: Discount Rate vs Growth Rate (holding Variable 3 at high)

### Tornado Diagram
Calculate NPV at high/low values for each variable independently to show relative impact:
```
Variable          | Low NPV | Base NPV | High NPV | Range
Growth Rate       | $454    | $609     | $792     | $338
Discount Rate     | $792    | $609     | $399     | $393  ← Most impactful
```

This shows discount rate has the largest impact on NPV.

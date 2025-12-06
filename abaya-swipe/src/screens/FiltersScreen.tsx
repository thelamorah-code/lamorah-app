import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Filters } from '../types';

interface FiltersScreenProps {
  navigation: any;
  route: {
    params: {
      currentFilters: Filters;
      onApplyFilters: (filters: Filters) => void;
    };
  };
}

const COLORS = ['Black', 'Navy', 'Grey', 'Burgundy', 'Beige', 'Green', 'Pink', 'Gold', 'Red', 'Blue'];
const STYLES = ['Classic', 'Modern', 'Embroidered', 'Luxury', 'Casual', 'Kimono'];
const PRICE_RANGES = [
  { label: 'Under $100', min: 0, max: 100 },
  { label: '$100 - $150', min: 100, max: 150 },
  { label: '$150 - $200', min: 150, max: 200 },
  { label: 'Over $200', min: 200, max: 1000 },
  { label: 'All Prices', min: 0, max: 1000 },
];

export const FiltersScreen: React.FC<FiltersScreenProps> = ({ navigation, route }) => {
  const { currentFilters, onApplyFilters } = route.params;
  const [selectedColors, setSelectedColors] = useState<string[]>(currentFilters.colors);
  const [selectedStyles, setSelectedStyles] = useState<string[]>(currentFilters.styles);
  const [priceRange, setPriceRange] = useState(currentFilters.priceRange);

  const toggleColor = (color: string) => {
    if (selectedColors.includes(color)) {
      setSelectedColors(selectedColors.filter(c => c !== color));
    } else {
      setSelectedColors([...selectedColors, color]);
    }
  };

  const toggleStyle = (style: string) => {
    if (selectedStyles.includes(style)) {
      setSelectedStyles(selectedStyles.filter(s => s !== style));
    } else {
      setSelectedStyles([...selectedStyles, style]);
    }
  };

  const handleApply = () => {
    onApplyFilters({
      colors: selectedColors,
      styles: selectedStyles,
      priceRange,
    });
    navigation.goBack();
  };

  const handleReset = () => {
    setSelectedColors([]);
    setSelectedStyles([]);
    setPriceRange({ min: 0, max: 1000 });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.cancelButton}>Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Filters</Text>
        <TouchableOpacity onPress={handleReset}>
          <Text style={styles.resetButton}>Reset</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Colors</Text>
          <View style={styles.optionsGrid}>
            {COLORS.map((color) => (
              <TouchableOpacity
                key={color}
                style={[
                  styles.option,
                  selectedColors.includes(color) && styles.selectedOption,
                ]}
                onPress={() => toggleColor(color)}
              >
                <Text
                  style={[
                    styles.optionText,
                    selectedColors.includes(color) && styles.selectedOptionText,
                  ]}
                >
                  {color}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Styles</Text>
          <View style={styles.optionsGrid}>
            {STYLES.map((style) => (
              <TouchableOpacity
                key={style}
                style={[
                  styles.option,
                  selectedStyles.includes(style) && styles.selectedOption,
                ]}
                onPress={() => toggleStyle(style)}
              >
                <Text
                  style={[
                    styles.optionText,
                    selectedStyles.includes(style) && styles.selectedOptionText,
                  ]}
                >
                  {style}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Price Range</Text>
          <View style={styles.priceOptions}>
            {PRICE_RANGES.map((range) => (
              <TouchableOpacity
                key={range.label}
                style={[
                  styles.priceOption,
                  priceRange.min === range.min &&
                    priceRange.max === range.max &&
                    styles.selectedPriceOption,
                ]}
                onPress={() => setPriceRange({ min: range.min, max: range.max })}
              >
                <Text
                  style={[
                    styles.priceOptionText,
                    priceRange.min === range.min &&
                      priceRange.max === range.max &&
                      styles.selectedPriceOptionText,
                  ]}
                >
                  {range.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.applyButton} onPress={handleApply}>
          <Text style={styles.applyButtonText}>Apply Filters</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFD700',
  },
  cancelButton: {
    fontSize: 16,
    color: '#CCC',
  },
  resetButton: {
    fontSize: 16,
    color: '#FFD700',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginTop: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 15,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  option: {
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#333',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
  },
  selectedOption: {
    backgroundColor: '#FFD700',
    borderColor: '#FFD700',
  },
  optionText: {
    color: '#CCC',
    fontSize: 14,
    fontWeight: '600',
  },
  selectedOptionText: {
    color: '#000',
  },
  priceOptions: {
    gap: 12,
  },
  priceOption: {
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#333',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  selectedPriceOption: {
    backgroundColor: '#FFD700',
    borderColor: '#FFD700',
  },
  priceOptionText: {
    color: '#CCC',
    fontSize: 16,
    fontWeight: '600',
  },
  selectedPriceOptionText: {
    color: '#000',
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  applyButton: {
    backgroundColor: '#FFD700',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  applyButtonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

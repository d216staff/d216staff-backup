import React from 'react';
import { View, Text, ScrollView, Linking, TouchableOpacity } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '../api/base44Client';
import { COLORS, SPACING, RADIUS } from '../lib/theme';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { HeaderBack, LoadingScreen } from '../components/ui/Common';
import { Icon } from '../components/ui/Icon';
import { format } from 'date-fns';

export default function MarketplaceScreen({ navigation }: any) {
  const { data: vendors = [], isLoading } = useQuery({
    queryKey: ['marketplace-vendors'],
    queryFn: () => base44.entities.Vendor.list(),
  });

  if (isLoading) return <LoadingScreen message="Loading Marketplace..." />;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.background }} contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}>
      <HeaderBack title="Marketplace" onBack={() => navigation.goBack()} />

      <Text style={{ color: COLORS.textSecondary, fontSize: 14, marginBottom: SPACING.xl }}>
        Local vendors and community marketplace
      </Text>

      {vendors.length === 0 ? (
        <Card style={{ padding: SPACING.xl, alignItems: 'center' }}>
          <Icon name="storefront" size={48} color={COLORS.textSecondary} style={{ marginBottom: SPACING.md }} />
          <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>Coming Soon</Text>
          <Text style={{ color: COLORS.textSecondary, textAlign: 'center', marginTop: SPACING.sm }}>
            The marketplace is being built. Check back soon for local vendors and products.
          </Text>
        </Card>
      ) : (
        vendors.map((vendor: any) => (
          <Card key={vendor.id} style={{ marginBottom: SPACING.md, padding: SPACING.lg }}>
            <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: 'bold' }}>{vendor.name}</Text>
            {vendor.category && <Badge color={COLORS.cyan} style={{ marginTop: SPACING.xs }}>{vendor.category}</Badge>}
            {vendor.description && (
              <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginTop: SPACING.sm }}>{vendor.description}</Text>
            )}
            {vendor.contact_email && (
              <Button
                title="Contact"
                variant="outline"
                size="sm"
                onPress={() => Linking.openURL(`mailto:${vendor.contact_email}`)}
                style={{ marginTop: SPACING.md, alignSelf: 'flex-start' }}
              />
            )}
          </Card>
        ))
      )}
    </ScrollView>
  );
}

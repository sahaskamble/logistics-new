/**
 * Helper functions to process order data for charts
 */

/**
 * Process orders for Total Order Trends chart
 * Groups orders by date for the last 30 days
 */
export function processOrderTrendsData(orders) {
  if (!orders || !Array.isArray(orders)) return [];

  // Get last 30 days
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  // Initialize all dates in range with 0 orders
  const dateMap = new Map();
  for (let i = 0; i <= 30; i++) {
    const date = new Date(thirtyDaysAgo);
    date.setDate(date.getDate() + i);
    const dateKey = date.toISOString().split('T')[0];
    dateMap.set(dateKey, { date: dateKey, orders: 0 });
  }

  // Count orders per date
  orders.forEach((order) => {
    if (order.created) {
      const orderDate = new Date(order.created);
      orderDate.setHours(0, 0, 0, 0);
      const dateKey = orderDate.toISOString().split('T')[0];
      
      if (dateMap.has(dateKey)) {
        dateMap.get(dateKey).orders += 1;
      }
    }
  });

  // Convert to array and sort by date
  return Array.from(dateMap.values()).sort((a, b) => 
    new Date(a.date) - new Date(b.date)
  );
}

/**
 * Process orders for Service Usage Distribution chart
 * Counts orders by service type
 * 
 * NOTE: Based on schema analysis, cfs_orders collection does NOT have a direct "service" field.
 * This function handles service data that might come from:
 * - Expanded relation fields (if service relation exists elsewhere)
 * - Alternative fields like deliveryType or other grouping fields
 * 
 * If service data is not available, consider using deliveryType or status for distribution.
 */
export function processServiceDistributionData(orders) {
  if (!orders || !Array.isArray(orders)) return [];

  // Count orders by service
  const serviceCount = new Map();
  
  orders.forEach((order) => {
    // Try to get service name from various possible sources:
    // 1. Direct service field (if it's a string/name field)
    // 2. Expanded service relation (if expanded, it might have a name/title field)
    // 3. Service type relation (if expanded)
    // 4. Fallback to deliveryType if service doesn't exist
    let serviceName = 'Unknown';
    
    if (order.service) {
      // If service is an object (expanded relation), try to get name/title
      if (typeof order.service === 'object') {
        serviceName = order.service.name || order.service.title || order.service.id || 'Unknown Service';
      } else {
        serviceName = order.service;
      }
    } else if (order.serviceType) {
      // Handle serviceType relation
      if (typeof order.serviceType === 'object') {
        serviceName = order.serviceType.name || order.serviceType.title || order.serviceType.id || 'Unknown Service Type';
      } else {
        serviceName = order.serviceType;
      }
    } else if (order.service_name) {
      serviceName = order.service_name;
    } else if (order.deliveryType) {
      // Fallback to deliveryType if service info is not available
      serviceName = `Delivery: ${order.deliveryType}`;
    } else {
      serviceName = 'No Service Info';
    }
    
    if (serviceCount.has(serviceName)) {
      serviceCount.set(serviceName, serviceCount.get(serviceName) + 1);
    } else {
      serviceCount.set(serviceName, 1);
    }
  });

  // Convert to array format for pie chart
  return Array.from(serviceCount.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value); // Sort by value descending
}

/**
 * Process orders for Accepted Orders chart
 * Groups accepted orders by date for the last 30 days
 */
export function processAcceptedOrdersData(orders) {
  if (!orders || !Array.isArray(orders)) return [];

  // Filter only accepted orders
  const acceptedOrders = orders.filter(
    order => order.status === 'Accepted' || order.status === 'approved'
  );

  // Get last 30 days
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  // Initialize all dates in range with 0 accepted orders
  const dateMap = new Map();
  for (let i = 0; i <= 30; i++) {
    const date = new Date(thirtyDaysAgo);
    date.setDate(date.getDate() + i);
    const dateKey = date.toISOString().split('T')[0];
    dateMap.set(dateKey, { date: dateKey, accepted: 0 });
  }

  // Count accepted orders per date
  acceptedOrders.forEach((order) => {
    if (order.created) {
      const orderDate = new Date(order.created);
      orderDate.setHours(0, 0, 0, 0);
      const dateKey = orderDate.toISOString().split('T')[0];
      
      if (dateMap.has(dateKey)) {
        dateMap.get(dateKey).accepted += 1;
      }
    }
  });

  // Convert to array and sort by date
  return Array.from(dateMap.values()).sort((a, b) => 
    new Date(a.date) - new Date(b.date)
  );
}


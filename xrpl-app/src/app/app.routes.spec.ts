import { routes } from './app.routes';

describe('app routes', () => {
     it('should provide an AMM route and a legacy /amm redirect', () => {
          const ammRoute = routes.find(route => route.path === 'create-amm');
          const ammAlias = routes.find(route => route.path === 'amm');

          expect(ammRoute).toBeDefined();
          expect(ammAlias?.redirectTo).toBe('/create-amm');
          expect(ammAlias?.pathMatch).toBe('full');
     });
});

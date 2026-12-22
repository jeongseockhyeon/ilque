package com.ilque.config;

import org.hibernate.community.dialect.SQLiteDialect;
import org.hibernate.community.dialect.identity.SQLiteIdentityColumnSupport;
import org.hibernate.dialect.identity.IdentityColumnSupport;

/** SQLite IDENTITY 컬럼에 명시된 SQL 타입을 보존하는 방언입니다. */
public class IlqueSQLiteDialect extends SQLiteDialect {

    private static final IdentityColumnSupport IDENTITY_COLUMN_SUPPORT =
            new SQLiteIdentityColumnSupport() {
                @Override
                public boolean hasDataTypeInIdentityColumn() {
                    return true;
                }

                @Override
                public String getIdentityColumnString(int type) {
                    return "";
                }
            };

    @Override
    public IdentityColumnSupport getIdentityColumnSupport() {
        return IDENTITY_COLUMN_SUPPORT;
    }
}
